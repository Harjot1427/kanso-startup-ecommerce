import app from './app.js';
import { connectDatabase } from './config/db.js';
import { env, validateRequiredProdEnv } from './config/env.js';
import Product from './models/Product.js';
import User from './models/User.js';
import { seedDatabase } from './scripts/seedData.js';
import { syncAdminCredentialsFromEnv } from './services/adminSyncService.js';

const ensureInitialSeed = async () => {
  if (process.env.AUTO_SEED_IF_EMPTY !== 'true') return;
  const [userCount, productCount] = await Promise.all([
    User.countDocuments(),
    Product.countDocuments(),
  ]);
  if (userCount === 0 && productCount === 0) {
    console.log('Empty database detected with AUTO_SEED_IF_EMPTY=true — seeding initial catalog...');
    await seedDatabase();
  }
};

const startServer = async () => {
  try {
    validateRequiredProdEnv();
    await connectDatabase();
    await ensureInitialSeed();
    await syncAdminCredentialsFromEnv();

    app.listen(env.port, () => {
      console.log(`API server listening on http://localhost:${env.port} (${env.nodeEnv})`);
    });
  } catch (error) {
    console.error('Failed to start server:', error.message);
    process.exit(1);
  }
};

startServer();
