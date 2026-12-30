import { MongoMemoryServer } from 'mongodb-memory-server';
import app from '../app.js';
import { connectDatabase } from '../config/db.js';
import { env } from '../config/env.js';
import { seedDatabase } from './seedData.js';

const startDemo = async () => {
  const mongod = await MongoMemoryServer.create();
  const uri = mongod.getUri();
  await connectDatabase(uri);
  await seedDatabase();

  const server = app.listen(env.port, () => {
    console.log(`Demo API running on http://localhost:${env.port} with seeded in-memory MongoDB`);
  });

  const shutdown = async () => {
    server.close();
    await mongod.stop();
    process.exit(0);
  };

  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
};

startDemo().catch((err) => {
  console.error('Failed to start demo server:', err);
  process.exit(1);
});
