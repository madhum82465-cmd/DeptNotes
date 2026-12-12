const path = require('path');
const dotenv = require('dotenv');
const mongoose = require('mongoose');

let mongoServer = null;

async function connectTestDb() {
  if (process.env.USE_MEMORY_DB === 'true') {
    const { MongoMemoryServer } = require('mongodb-memory-server');
    mongoServer = await MongoMemoryServer.create({
      binary: { version: '6.0.14' },
    });
    await mongoose.connect(mongoServer.getUri());
    return;
  }

  if (!process.env.TEST_MONGO_URI && !process.env.MONGO_URI) {
    dotenv.config({ path: path.resolve(__dirname, '../../.env'), quiet: true });
  }

  const uri = process.env.TEST_MONGO_URI || process.env.MONGO_URI;
  if (!uri) {
    throw new Error('Set TEST_MONGO_URI, MONGO_URI, or USE_MEMORY_DB=true to run tests');
  }

  await mongoose.connect(uri, { dbName: 'deptnotes_test' });
}

async function clearTestDb() {
  const { collections } = mongoose.connection;
  await Promise.all(Object.values(collections).map((col) => col.deleteMany({})));
}

async function closeTestDb() {
  if (mongoose.connection.readyState === 1 && !mongoServer) {
    await clearTestDb();
  }
  await mongoose.disconnect();
  if (mongoServer) {
    await mongoServer.stop();
  }
}

module.exports = {
  connectTestDb,
  clearTestDb,
  closeTestDb,
};
