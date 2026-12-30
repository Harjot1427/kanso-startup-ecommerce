import mongoose from 'mongoose';
import { connectDatabase } from '../config/db.js';
import { seedDatabase } from './seedData.js';

const run = async () => {
  try {
    await connectDatabase();
    await seedDatabase();
    await mongoose.disconnect();
    console.log('Database seed complete.');
    process.exit(0);
  } catch (err) {
    console.error('Database seed failed:', err);
    process.exit(1);
  }
};

run();
