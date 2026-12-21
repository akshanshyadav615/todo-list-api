const path = require('path');
const createStore = require('./store');
const createApp = require('./app');

const PORT = process.env.PORT || 3000;
createStore(path.join(__dirname, 'data.json'))
  .then((db) => createApp(db).listen(PORT, () => console.log(`Open http://localhost:${PORT}`)))
  .catch((err) => { console.error('Could not connect to the database:', err.message); process.exit(1); });
