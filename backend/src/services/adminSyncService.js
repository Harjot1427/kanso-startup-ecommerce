import crypto from 'crypto';
import User from '../models/User.js';

export const computeAdminEnvFingerprint = (email, password) =>
  crypto
    .createHash('sha256')
    .update(`${String(email).trim().toLowerCase()}:${String(password)}`)
    .digest('hex');

/**
 * Synchronizes the admin account in MongoDB with SEED_ADMIN_EMAIL / SEED_ADMIN_PASSWORD
 * when those environment variables are configured and have changed since the last sync.
 * Preserves in-app password changes across restarts when env vars are unchanged.
 */
export const syncAdminCredentialsFromEnv = async () => {
  const adminEmail = process.env.SEED_ADMIN_EMAIL?.trim().toLowerCase();
  const adminPassword = process.env.SEED_ADMIN_PASSWORD;

  if (!adminEmail || !adminPassword || adminPassword.length < 6) {
    return { synced: false, reason: 'missing_or_invalid_env' };
  }

  const envFingerprint = computeAdminEnvFingerprint(adminEmail, adminPassword);

  let admin = await User.findOne({ email: adminEmail }).select('+password +adminEnvSyncHash');
  if (!admin) {
    admin = await User.findOne({ role: 'admin' }).select('+password +adminEnvSyncHash');
  }

  if (!admin) {
    const created = await User.create({
      name: 'Store Admin',
      email: adminEmail,
      password: adminPassword,
      role: 'admin',
      adminEnvSyncHash: envFingerprint,
    });
    if (process.env.NODE_ENV !== 'test') {
      console.log('Admin account initialized from environment configuration.');
    }
    return { synced: true, action: 'created', userId: String(created._id) };
  }

  if (admin.adminEnvSyncHash === envFingerprint) {
    return { synced: false, reason: 'already_synced' };
  }

  const passwordMatches = admin.password ? await admin.comparePassword(adminPassword) : false;

  admin.email = adminEmail;
  admin.role = 'admin';
  admin.isBlocked = false;
  admin.adminEnvSyncHash = envFingerprint;
  if (!passwordMatches) {
    admin.password = adminPassword; // Hashed via User pre-save bcryptjs hook
  }

  await admin.save();

  if (process.env.NODE_ENV !== 'test') {
    console.log('Admin credentials synchronized from environment configuration.');
  }

  return { synced: true, action: 'updated', userId: String(admin._id) };
};
