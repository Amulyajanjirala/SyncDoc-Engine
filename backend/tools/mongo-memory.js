const { MongoMemoryServer } = require('mongodb-memory-server');

async function start() {
  const mongo = await MongoMemoryServer.create({
    instance: { port: 27017, dbName: 'syncdoc', storageEngine: 'wiredTiger' }
  });
  console.log(`MongoDB memory server running at ${mongo.getUri()}`);
  const stop = async () => {
    await mongo.stop();
    process.exit(0);
  };
  process.on('SIGINT', stop);
  process.on('SIGTERM', stop);
  setInterval(() => {}, 1000);
}

start().catch(error => {
  console.error(error);
  process.exit(1);
});
