import mongoose from 'mongoose';
import { env } from './env.js';

export const connectDatabase = async (uriOverride) => {
  const uri = uriOverride || env.mongodbUri;
  if (!uri) {
    throw new Error(
      'MONGODB_URI is not defined. Configure MONGODB_URI in backend/.env or run npm run dev:demo for an in-memory demo database.'
    );
  }

  mongoose.set('strictQuery', true);
  const conn = await mongoose.connect(uri, {
    autoIndex: !env.isProd,
  });

  if (!env.isTest) {
    console.log(`MongoDB connected: ${conn.connection.host}/${conn.connection.name}`);
  }
  return conn;
};
