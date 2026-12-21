const express = require('express');
const path = require('path');
const swaggerUi = require('swagger-ui-express');
const createAuth = require('./auth');
const spec = require('./swagger');

const OPTIONS = {
  status: ['pending', 'done'],
  priority: ['low', 'medium', 'high'],
  category: ['study', 'personal', 'work'],
};
const validDate = (d) =>
  d === null || (/^\d{4}-\d{2}-\d{2}$/.test(d) && !isNaN(Date.parse(d)) && new Date(d).toISOString().startsWith(d));
const wrap = (fn) => (req, res, next) => fn(req, res, next).catch(next);

// Picks the allowed fields from the body, or returns an error message
function read(body = {}) {
  const data = {};
  if (body.title !== undefined) {
    const t = typeof body.title === 'string' ? body.title.trim() : '';
    if (!t || t.length > 200) return { error: 'Title must be 1-200 characters' };
    data.title = t;
  }
  for (const [key, allowed] of Object.entries(OPTIONS)) {
    if (body[key] === undefined) continue;
    if (!allowed.includes(body[key])) return { error: `${key} must be: ${allowed.join(', ')}` };
    data[key] = body[key];
  }
  if (body.dueDate !== undefined) {
    if (!validDate(body.dueDate)) return { error: 'Due date must be YYYY-MM-DD or null' };
    data.dueDate = body.dueDate;
  }
  return { data };
}

module.exports = (db) => {
  const app = express();
  const { router, requireLogin, newId } = createAuth(db, wrap);
  app.use(express.json());
  app.use(express.static(path.join(__dirname, 'public')));
  app.use('/docs', swaggerUi.serve, swaggerUi.setup(spec));
  app.use('/auth', router);
  app.use('/tasks', requireLogin);

  // Every query includes userId, so users only reach their own tasks
  const loadTask = wrap(async (req, res, next) => {
    [req.task] = await db.tasks.find({ id: Number(req.params.id), userId: req.userId });
    if (!req.task) return res.status(404).json({ error: 'Task not found' });
    next();
  });
  const show = ({ userId, ...task }) => task;

  app.get('/tasks', wrap(async (req, res) => {
    const { status, category, search } = req.query;
    let list = await db.tasks.find({ userId: req.userId });
    if (status) list = list.filter((t) => t.status === status);
    if (category) list = list.filter((t) => t.category === category);
    if (search) list = list.filter((t) => t.title.toLowerCase().includes(String(search).toLowerCase()));
    res.json(list.map(show));
  }));

  app.get('/tasks/:id', loadTask, (req, res) => res.json(show(req.task)));

  app.post('/tasks', wrap(async (req, res) => {
    const { data, error } = read(req.body);
    if (error || !data.title) return res.status(400).json({ error: error || 'Title is required' });
    const task = { id: newId(), title: data.title, status: 'pending', priority: data.priority || 'medium',
      category: data.category || 'study', dueDate: data.dueDate || null };
    await db.tasks.add({ ...task, userId: req.userId });
    res.status(201).json(task);
  }));

  app.patch('/tasks/:id', loadTask, wrap(async (req, res) => {
    const { data, error } = read(req.body);
    if (error || !Object.keys(data).length) return res.status(400).json({ error: error || 'Send something to update' });
    await db.tasks.update({ id: req.task.id, userId: req.userId }, data);
    res.json(show({ ...req.task, ...data }));
  }));

  // Clear completed
  app.delete('/tasks/completed', wrap(async (req, res) => {
    res.json({ deleted: await db.tasks.remove({ userId: req.userId, status: 'done' }) });
  }));

  app.delete('/tasks/:id', loadTask, wrap(async (req, res) => {
    await db.tasks.remove({ id: req.task.id, userId: req.userId });
    res.json({ message: 'Task deleted' });
  }));

  app.use((req, res) => res.status(404).json({ error: 'Route not found' }));
  app.use((err, req, res, next) => {
    const status = err.status || 500;
    if (status === 500) console.error(err.message);
    res.status(status).json({ error: status === 400 ? 'Invalid JSON' : 'Server error' });
  });
  return app;
};
