// Keeps tasks in memory and saves them to a JSON file so they survive restarts
const fs = require('fs');

module.exports = function createStore(file) {
  let tasks = [];
  if (file && fs.existsSync(file)) tasks = JSON.parse(fs.readFileSync(file, 'utf8'));
  tasks = tasks.map((t) => ({ priority: 'medium', dueDate: null, ...t }));
  let nextId = tasks.reduce((max, t) => Math.max(max, t.id), 0) + 1;
  const save = () => { if (file) fs.writeFileSync(file, JSON.stringify(tasks, null, 2)); };

  return {
    all: () => tasks,
    find: (id) => tasks.find((t) => t.id === id),
    add(title, priority = 'medium', dueDate = null) {
      const task = { id: nextId++, title, status: 'pending', priority, dueDate };
      tasks.push(task);
      save();
      return task;
    },
    update(task, changes) {
      Object.assign(task, changes);
      save();
      return task;
    },
    remove(task) {
      tasks = tasks.filter((t) => t !== task);
      save();
    },
  };
};
