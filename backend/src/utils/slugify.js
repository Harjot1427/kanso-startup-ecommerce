import crypto from 'crypto';

export const slugifyText = (text = '') =>
  String(text)
    .toLowerCase()
    .trim()
    .replace(/['’"]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');

export const generateUniqueSlug = async (Model, baseText, excludeId = null) => {
  const base = slugifyText(baseText) || 'item';
  let candidate = base;
  let counter = 1;

  // eslint-disable-next-line no-constant-condition
  while (true) {
    const query = { slug: candidate };
    if (excludeId) {
      query._id = { $ne: excludeId };
    }
    const existing = await Model.findOne(query).select('_id').lean();
    if (!existing) return candidate;
    counter += 1;
    candidate = `${base}-${counter}`;
  }
};

export const generateOrderNumber = () => {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  const rand = crypto.randomBytes(2).toString('hex').toUpperCase();
  const digits = Math.floor(1000 + Math.random() * 9000);
  return `KNS-${y}${m}${d}-${digits}${rand}`;
};
