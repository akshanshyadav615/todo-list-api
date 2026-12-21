// Register, login and the check that protects /tasks
const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const crypto = require('crypto');

const SECRET = process.env.JWT_SECRET || crypto.randomBytes(32).toString('hex');
const newId = () => Date.now() * 100 + crypto.randomInt(100);

module.exports = (db, wrap) => {
  const router = express.Router();
  const token = (user) => ({ token: jwt.sign({ userId: user.id }, SECRET, { expiresIn: '7d' }), username: user.username });

  router.post('/register', wrap(async (req, res) => {
    const { username, password } = req.body || {};
    if (typeof username !== 'string' || !/^\w{3,20}$/.test(username) || typeof password !== 'string' || password.length < 6)
      return res.status(400).json({ error: 'Username: 3-20 letters or numbers. Password: at least 6 characters' });
    const name = username.toLowerCase();
    if ((await db.users.find({ username: name })).length) return res.status(409).json({ error: 'Username already taken' });
    const user = { id: newId(), username: name, password: await bcrypt.hash(password, 10) };
    await db.users.add(user);
    res.status(201).json(token(user));
  }));

  router.post('/login', wrap(async (req, res) => {
    const { username, password } = req.body || {};
    const [user] = await db.users.find({ username: String(username).toLowerCase() });
    if (!user || !(await bcrypt.compare(String(password), user.password)))
      return res.status(401).json({ error: 'Wrong username or password' });
    res.json(token(user));
  }));

  const requireLogin = (req, res, next) => {
    try {
      req.userId = jwt.verify((req.headers.authorization || '').replace('Bearer ', ''), SECRET).userId;
      next();
    } catch {
      res.status(401).json({ error: 'Please log in' });
    }
  };
  return { router, requireLogin, newId };
};
