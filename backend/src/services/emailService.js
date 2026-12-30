import nodemailer from 'nodemailer';
import { env } from '../config/env.js';

let cachedTransporter = null;

export const isSmtpConfigured = () => {
  const { host, user, pass } = env.smtp;
  return Boolean(
    host &&
      user &&
      pass &&
      !user.startsWith('your_') &&
      !pass.startsWith('your_')
  );
};

const getTransporter = () => {
  if (!isSmtpConfigured()) return null;
  if (!cachedTransporter) {
    cachedTransporter = nodemailer.createTransport({
      host: env.smtp.host,
      port: env.smtp.port,
      secure: env.smtp.secure,
      auth: {
        user: env.smtp.user,
        pass: env.smtp.pass,
      },
    });
  }
  return cachedTransporter;
};

export const sendEmail = async ({ to, subject, html, text }) => {
  const transporter = getTransporter();
  if (!transporter) {
    if (!env.isTest) {
      console.info(`[Email Preview - SMTP not configured] To: ${to} | Subject: ${subject}`);
    }
    return { delivered: false, previewLogged: true };
  }

  const info = await transporter.sendMail({
    from: env.smtp.from,
    to,
    subject,
    text,
    html,
  });

  return { delivered: true, messageId: info.messageId };
};

export const sendOrderConfirmationEmail = async (order, storeName = 'Kanso Studio') => {
  const itemsRows = order.items
    .map(
      (item) =>
        `<tr>
          <td style="padding:8px 0;border-bottom:1px solid #eee;">${item.name}${
          item.size || item.color ? ` (${[item.size, item.color].filter(Boolean).join(', ')})` : ''
        } × ${item.quantity}</td>
          <td style="padding:8px 0;border-bottom:1px solid #eee;text-align:right;">₹${item.lineTotal.toLocaleString(
            'en-IN'
          )}</td>
        </tr>`
    )
    .join('');

  const html = `
    <div style="font-family:sans-serif;max-width:600px;margin:0 auto;color:#1c1917;background:#faf8f5;padding:28px;border-radius:12px;">
      <h2 style="margin:0 0 8px;">Thank you for your order, ${order.shippingAddress.fullName}</h2>
      <p style="color:#6b655e;margin:0 0 20px;">Order <strong>${order.orderNumber}</strong> has been received (${order.orderStatus.toUpperCase()}).</p>
      <table style="width:100%;border-collapse:collapse;background:#ffffff;padding:16px;border-radius:8px;">
        <tbody>${itemsRows}</tbody>
      </table>
      <div style="margin-top:16px;text-align:right;font-size:15px;">
        <div>Subtotal: ₹${order.pricing.itemsSubtotal.toLocaleString('en-IN')}</div>
        ${
          order.pricing.couponDiscount > 0
            ? `<div>Coupon (${order.pricing.couponCode}): -₹${order.pricing.couponDiscount.toLocaleString(
                'en-IN'
              )}</div>`
            : ''
        }
        <div>Shipping: ${
          order.pricing.shippingCharge === 0 ? 'FREE' : `₹${order.pricing.shippingCharge}`
        }</div>
        <div style="font-size:18px;font-weight:bold;margin-top:6px;">Total: ₹${order.pricing.totalAmount.toLocaleString(
          'en-IN'
        )}</div>
      </div>
      <p style="margin-top:24px;color:#6b655e;font-size:13px;">Shipping to: ${order.shippingAddress.addressLine1}, ${order.shippingAddress.city}, ${order.shippingAddress.state} ${order.shippingAddress.postalCode}</p>
      <p style="margin-top:12px;color:#6b655e;font-size:12px;">— ${storeName}</p>
    </div>
  `;

  try {
    return await sendEmail({
      to: order.shippingAddress.email,
      subject: `Order Confirmed: ${order.orderNumber} — ${storeName}`,
      text: `Thank you for your order ${order.orderNumber}. Total: INR ${order.pricing.totalAmount}.`,
      html,
    });
  } catch (err) {
    console.warn('Order confirmation email failed:', err.message);
    return { delivered: false, error: err.message };
  }
};

export const sendPasswordResetEmail = async ({ to, name, resetUrl, storeName = 'Kanso Studio' }) => {
  const html = `
    <div style="font-family:sans-serif;max-width:560px;margin:0 auto;color:#1c1917;background:#faf8f5;padding:28px;border-radius:12px;">
      <h2 style="margin-top:0;">Reset Your Password</h2>
      <p>Hello ${name},</p>
      <p>We received a request to reset your ${storeName} password. Click the button below within 30 minutes to choose a new password:</p>
      <p style="margin:24px 0;">
        <a href="${resetUrl}" style="background:#1c1917;color:#ffffff;padding:12px 24px;border-radius:8px;text-decoration:none;font-weight:600;">Reset Password</a>
      </p>
      <p style="color:#6b655e;font-size:13px;">If you did not request this, you can safely ignore this email.</p>
    </div>
  `;

  return sendEmail({
    to,
    subject: `Password Reset Request — ${storeName}`,
    text: `Reset your ${storeName} password using this link: ${resetUrl}`,
    html,
  });
};
