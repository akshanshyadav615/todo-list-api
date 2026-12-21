const express = require('express');
const path = require('path');
const createStore = require('./store');

const STATUSES = ['pending', 'done'];
const PRIORITIES = ['low', 'medium', 'high'];
// null means no due date; otherwise a real date written as YYYY-MM-DD
const validDate = (d) =>
  d === null ||
  (typeof d === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(d) &&
    !isNaN(Date.parse(d)) && new Date(d).toISOString().startsWith(d));
// Returns an error message, or nothing if priority and dueDate are fine
const checkExtras = ({ priority, dueDate }) => {
  if (priority !== undefined && !PRIORITIES.includes(priority)) return 'Priority must be low, medium or high';
  if (dueDate !== undefined && !validDate(dueDate)) return 'Due date must be YYYY-MM-DD or null';
};
const validTitle = (t) => typeof t === 'string' && t.trim().length > 0 && t.trim().length <= 200;

module.exports = function createApp(file) {
  const app = express();
  const store = createStore(file);
  app.use(express.json());
  app.use(express.static(path.join(__dirname, 'public')));

  // Finds the task for every route that has :id
  const loadTask = (req, res, next) => {
    req.task = store.find(Number(req.params.id));
    if (!req.task) return res.status(404).json({ error: 'Task not found' });
    next();
  };

  // View all, with optional ?status=done and ?search=word
  app.get('/tasks', (req, res) => {
    const { status, search } = req.query;
    if (status !== undefined && !STATUSES.includes(status))
      return res.status(400).json({ error: 'Status must be pending or done' });
    let result = store.all();
    if (status) result = result.filter((t) => t.status === status);
    if (search) result = result.filter((t) => t.title.toLowerCase().includes(String(search).toLowerCase()));
    res.json(result);
  });

  app.get('/tasks/:id', loadTask, (req, res) => res.json(req.task));

  app.post('/tasks', (req, res) => {
    const { title } = req.body || {};
    if (!validTitle(title))
      return res.status(400).json({ error: 'Title is required (1-200 characters)' });
    const error = checkExtras(req.body);
    if (error) return res.status(400).json({ error });
    res.status(201).json(store.add(title.trim(), req.body.priority, req.body.dueDate));
  });

  app.patch('/tasks/:id', loadTask, (req, res) => {
    const { title, status } = req.body || {};
    const changes = {};
    if (title !== undefined) {
      if (!validTitle(title)) return res.status(400).json({ error: 'Title must be 1-200 characters' });
      changes.title = title.trim();
    }
    if (status !== undefined) {
      if (!STATUSES.includes(status)) return res.status(400).json({ error: 'Status must be pending or done' });
      changes.status = status;
    }
    const error = checkExtras(req.body || {});
    if (error) return res.status(400).json({ error });
    const { priority, dueDate } = req.body || {};
    if (priority !== undefined) changes.priority = priority;
    if (dueDate !== undefined) changes.dueDate = dueDate;
    if (!Object.keys(changes).length) return res.status(400).json({ error: 'Send something to update' });
    res.json(store.update(req.task, changes));
  });

  app.delete('/tasks/:id', loadTask, (req, res) => {
    store.remove(req.task);
    res.json({ message: 'Task deleted' });
  });

  app.use((req, res) => res.status(404).json({ error: 'Route not found' }));
  app.use((err, req, res, next) => {
    const status = err.status || 500;
    res.status(status).json({ error: status === 400 ? 'Invalid JSON' : 'Server error' });
  });

  return app;
};
