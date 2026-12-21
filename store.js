// Uses MongoDB when MONGODB_URI is set, otherwise a local data.json file
const fs = require('fs');

function fileDb(file) {
  let data = { users: [], tasks: [] };
  if (file && fs.existsSync(file)) data = JSON.parse(fs.readFileSync(file, 'utf8'));
  const save = () => { if (file) fs.writeFileSync(file, JSON.stringify(data, null, 2)); };
  const match = (q) => (doc) => Object.entries(q).every(([k, v]) => doc[k] === v);
  const collection = (name) => ({
    find: async (q) => data[name].filter(match(q)).map((d) => ({ ...d })),
    add: async (doc) => { data[name].push({ ...doc }); save(); },
    update: async (q, changes) => { data[name].filter(match(q)).forEach((d) => Object.assign(d, changes)); save(); },
    remove: async (q) => {
      const before = data[name].length;
      data[name] = data[name].filter((d) => !match(q)(d));
      save();
      return before - data[name].length;
    },
  });
  return { users: collection('users'), tasks: collection('tasks') };
}

async function mongoDb(uri) {
  const { MongoClient } = require('mongodb');
  const client = await new MongoClient(uri).connect();
  const db = client.db('todo');
  await db.collection('users').createIndex({ username: 1 }, { unique: true });
  const collection = (name) => {
    const c = db.collection(name);
    return {
      find: (q) => c.find(q, { projection: { _id: 0 } }).toArray(),
      add: (doc) => c.insertOne({ ...doc }),
      update: (q, changes) => c.updateMany(q, { $set: changes }),
      remove: async (q) => (await c.deleteMany(q)).deletedCount,
    };
  };
  return { users: collection('users'), tasks: collection('tasks') };
}

module.exports = async (file) => (process.env.MONGODB_URI ? mongoDb(process.env.MONGODB_URI) : fileDb(file));
