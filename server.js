const path = require('path');
const createApp = require('./app');

const PORT = process.env.PORT || 3000;
createApp(path.join(__dirname, 'tasks.json')).listen(PORT, () =>
  console.log(`Open http://localhost:${PORT}`)
);
