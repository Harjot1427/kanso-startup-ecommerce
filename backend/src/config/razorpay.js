import crypto from 'crypto';
import Razorpay from 'razorpay';
import { env } from './env.js';

export const isRazorpayConfigured = () => {
  const { keyId, keySecret } = env.razorpay;
  return Boolean(
    keyId &&
      keySecret &&
      !keyId.includes('your_key_id') &&
      !keySecret.includes('your_razorpay_key_secret')
  );
};

export const getRazorpayInstance = () => {
  if (!isRazorpayConfigured()) {
    return null;
  }
  return new Razorpay({
    key_id: env.razorpay.keyId,
    key_secret: env.razorpay.keySecret,
  });
};

export const verifyRazorpaySignature = ({ razorpayOrderId, razorpayPaymentId, razorpaySignature }) => {
  if (!env.razorpay.keySecret || !razorpayOrderId || !razorpayPaymentId || !razorpaySignature) {
    return false;
  }
  const body = `${razorpayOrderId}|${razorpayPaymentId}`;
  const expected = crypto
    .createHmac('sha256', env.razorpay.keySecret)
    .update(body)
    .digest('hex');

  const expectedBuf = Buffer.from(expected, 'utf8');
  const providedBuf = Buffer.from(razorpaySignature, 'utf8');
  if (expectedBuf.length !== providedBuf.length) return false;
  return crypto.timingSafeEqual(expectedBuf, providedBuf);
};

export const verifyRazorpayWebhookSignature = (rawBody, signature) => {
  if (!env.razorpay.webhookSecret || !signature || !rawBody) {
    return false;
  }
  const payload = Buffer.isBuffer(rawBody) ? rawBody : Buffer.from(String(rawBody));
  const expected = crypto
    .createHmac('sha256', env.razorpay.webhookSecret)
    .update(payload)
    .digest('hex');

  const expectedBuf = Buffer.from(expected, 'utf8');
  const providedBuf = Buffer.from(signature, 'utf8');
  if (expectedBuf.length !== providedBuf.length) return false;
  return crypto.timingSafeEqual(expectedBuf, providedBuf);
};
