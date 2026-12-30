import PDFDocument from 'pdfkit';
import StoreSettings from '../models/StoreSettings.js';

export const generateOrderInvoicePdf = async (order, res) => {
  const settings = await StoreSettings.getOrCreate();
  const doc = new PDFDocument({ margin: 48, size: 'A4' });

  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader(
    'Content-Disposition',
    `attachment; filename="invoice-${order.orderNumber}.pdf"`
  );

  doc.pipe(res);

  const currency = settings.currencyCode === 'INR' ? 'INR ' : `${settings.currencySymbol || '$'} `;

  // Header
  doc
    .fontSize(22)
    .fillColor('#1C1917')
    .text(settings.storeName || 'Kanso Studio', 48, 48);
  doc
    .fontSize(9)
    .fillColor('#6B655E')
    .text(settings.address || '', 48, 76, { width: 260 })
    .text(`${settings.contactEmail || ''} · ${settings.contactPhone || ''}`, 48, 102);

  doc
    .fontSize(18)
    .fillColor('#1C1917')
    .text('TAX INVOICE', 360, 48, { align: 'right' });
  doc
    .fontSize(10)
    .fillColor('#44403C')
    .text(`Order #: ${order.orderNumber}`, 360, 76, { align: 'right' })
    .text(`Date: ${new Date(order.createdAt).toLocaleDateString('en-IN')}`, 360, 92, {
      align: 'right',
    })
    .text(
      `Payment: ${order.paymentMethod.toUpperCase()} (${order.paymentStatus.toUpperCase()})`,
      360,
      108,
      { align: 'right' }
    )
    .text(`Order Status: ${order.orderStatus.toUpperCase()}`, 360, 124, { align: 'right' });

  doc.moveTo(48, 152).lineTo(547, 152).strokeColor('#E6E0D6').stroke();

  // Shipping Address
  doc.fontSize(10).fillColor('#6B655E').text('SHIP TO:', 48, 168);
  const addr = order.shippingAddress;
  doc
    .fontSize(10.5)
    .fillColor('#1C1917')
    .text(addr.fullName, 48, 184)
    .fontSize(9.5)
    .fillColor('#44403C')
    .text(addr.addressLine1, 48, 200)
    .text(addr.addressLine2 ? addr.addressLine2 : '', 48, 214)
    .text(
      `${addr.city}, ${addr.state} ${addr.postalCode}`,
      48,
      addr.addressLine2 ? 228 : 214
    )
    .text(addr.country || 'India', 48, addr.addressLine2 ? 242 : 228)
    .text(`Phone: ${addr.phone} · Email: ${addr.email}`, 48, addr.addressLine2 ? 256 : 242);

  // Table header
  let y = 290;
  doc.rect(48, y, 499, 24).fill('#F3EFE9');
  doc
    .fontSize(9.5)
    .fillColor('#1C1917')
    .text('ITEM', 58, y + 7)
    .text('QTY', 320, y + 7, { width: 45, align: 'right' })
    .text('UNIT PRICE', 375, y + 7, { width: 75, align: 'right' })
    .text('TOTAL', 460, y + 7, { width: 77, align: 'right' });

  y += 32;

  for (const item of order.items) {
    if (y > 700) {
      doc.addPage();
      y = 48;
    }
    const variantParts = [item.size, item.color].filter(Boolean).join(' / ');
    const label = variantParts ? `${item.name} (${variantParts})` : item.name;
    doc
      .fontSize(9.5)
      .fillColor('#1C1917')
      .text(label, 58, y, { width: 255 })
      .text(String(item.quantity), 320, y, { width: 45, align: 'right' })
      .text(`${currency}${item.unitPrice.toLocaleString('en-IN')}`, 375, y, {
        width: 75,
        align: 'right',
      })
      .text(`${currency}${item.lineTotal.toLocaleString('en-IN')}`, 460, y, {
        width: 77,
        align: 'right',
      });

    y += 24;
    doc.moveTo(48, y - 4).lineTo(547, y - 4).strokeColor('#F0ECE5').stroke();
  }

  // Summary totals
  y += 14;
  const { pricing } = order;
  const addSummaryRow = (label, value, bold = false) => {
    doc
      .fontSize(bold ? 11 : 9.5)
      .fillColor(bold ? '#1C1917' : '#44403C')
      .text(label, 340, y, { width: 115, align: 'right' })
      .text(value, 460, y, { width: 77, align: 'right' });
    y += bold ? 22 : 18;
  };

  addSummaryRow('Items Subtotal:', `${currency}${pricing.itemsSubtotal.toLocaleString('en-IN')}`);
  if (pricing.productDiscount > 0) {
    addSummaryRow(
      'Savings on MRP:',
      `-${currency}${pricing.productDiscount.toLocaleString('en-IN')}`
    );
  }
  if (pricing.couponDiscount > 0) {
    addSummaryRow(
      `Coupon (${pricing.couponCode}):`,
      `-${currency}${pricing.couponDiscount.toLocaleString('en-IN')}`
    );
  }
  addSummaryRow(
    'Shipping:',
    pricing.shippingCharge === 0
      ? 'FREE'
      : `${currency}${pricing.shippingCharge.toLocaleString('en-IN')}`
  );
  doc.moveTo(340, y).lineTo(547, y).strokeColor('#1C1917').stroke();
  y += 8;
  addSummaryRow('Grand Total:', `${currency}${pricing.totalAmount.toLocaleString('en-IN')}`, true);

  if (order.tracking?.trackingNumber) {
    y += 12;
    doc
      .fontSize(9.5)
      .fillColor('#44403C')
      .text(
        `Shipment Tracking: ${order.tracking.courier || 'Courier'} — ${order.tracking.trackingNumber}`,
        48,
        y
      );
  }

  doc
    .fontSize(8.5)
    .fillColor('#6B655E')
    .text(
      `Thank you for shopping with ${settings.storeName}. This is a computer-generated invoice.`,
      48,
      760,
      { align: 'center', width: 499 }
    );

  doc.end();
};
