import useStoreConfig from '../../store/useStoreConfig';
import { formatCurrency, useDocumentTitle } from '../../utils/helpers';

const PolicyPage = ({ type }) => {
  const { settings } = useStoreConfig();
  const storeName = settings.storeName || 'Kanso Studio';
  const symbol = settings.currencySymbol || '₹';

  const policies = {
    privacy: {
      title: 'Privacy Policy',
      updated: 'December 2026',
      sections: [
        {
          heading: '1. Information We Collect',
          body: `${storeName} collects only the information necessary to process your orders and improve your shopping experience: your name, email address, phone number, shipping addresses, and order history. Payment card or UPI credentials are handled directly by Razorpay and are never stored on our servers.`,
        },
        {
          heading: '2. How We Use Your Data',
          body: 'We use your contact details strictly to fulfill deliveries, generate tax invoices, send order status notifications, and respond to support inquiries. Newsletter emails are sent only if you explicitly opt in.',
        },
        {
          heading: '3. Data Protection & Your Rights',
          body: `Passwords are salted and hashed with bcrypt, and API communication runs over encrypted HTTPS. To request deletion or export of your account data, email ${settings.contactEmail}.`,
        },
      ],
    },
    terms: {
      title: 'Terms & Conditions',
      updated: 'December 2026',
      sections: [
        {
          heading: '1. Storefront Usage & Pricing',
          body: `All prices listed on ${storeName} include applicable taxes unless noted otherwise. In rare cases of typographical pricing errors or concurrent stock depletion, we reserve the right to cancel and fully refund the affected order.`,
        },
        {
          heading: '2. Order Acceptance & Payments',
          body: 'Orders are confirmed upon successful Razorpay payment verification or Cash on Delivery confirmation. Coupon codes are subject to minimum cart thresholds and expiration dates.',
        },
        {
          heading: '3. Intellectual Property',
          body: `All product photography, copy, and branding displayed on ${storeName} remain the property of ${storeName} and may not be reproduced commercially without written permission.`,
        },
      ],
    },
    shipping: {
      title: 'Shipping Policy',
      updated: 'December 2026',
      sections: [
        {
          heading: '1. Processing & Dispatch',
          body: 'In-stock items are carefully packed using recyclable honeycomb wrap and dispatched within 1–2 business days from our studio.',
        },
        {
          heading: '2. Shipping Rates & Free Delivery',
          body: `Orders totaling ${formatCurrency(
            settings.freeShippingThreshold,
            symbol
          )} or more qualify for complimentary shipping. Orders under that threshold incur a flat shipping fee of ${formatCurrency(
            settings.shippingCharge,
            symbol
          )}.`,
        },
        {
          heading: '3. Tracking Your Shipment',
          body: 'Once your order ships, a courier tracking number is added to your Account > Orders page so you can monitor transit progress.',
        },
      ],
    },
    returns: {
      title: 'Return & Refund Policy',
      updated: 'December 2026',
      sections: [
        {
          heading: '1. 14-Day Return Window',
          body: 'Unused items in original, unwashed condition with tags and packaging intact may be returned or exchanged within 14 days of delivery.',
        },
        {
          heading: '2. Damaged or Incorrect Items',
          body: `If your parcel arrives damaged or contains an incorrect item, please contact ${settings.contactEmail} within 48 hours of delivery with order number and photos for a complimentary replacement or full refund.`,
        },
        {
          heading: '3. Refund Timelines',
          body: 'Approved refunds for Razorpay payments are credited back to the original payment method within 5–7 business days. Cancellations prior to dispatch automatically restore inventory and initiate refund processing.',
        },
      ],
    },
  };

  const doc = policies[type] || policies.privacy;
  useDocumentTitle(`${doc.title} — ${storeName}`);

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-14 space-y-8">
      <div className="border-b border-sand pb-6">
        <span className="text-xs font-semibold uppercase tracking-widest text-terracotta">
          Last Updated: {doc.updated}
        </span>
        <h1 className="font-serif text-4xl font-medium text-ink mt-1">{doc.title}</h1>
      </div>

      <div className="space-y-6">
        {doc.sections.map((sec) => (
          <section key={sec.heading} className="space-y-2">
            <h2 className="font-serif text-xl font-medium text-ink">{sec.heading}</h2>
            <p className="text-sm sm:text-base text-muted leading-relaxed">{sec.body}</p>
          </section>
        ))}
      </div>
    </div>
  );
};

export default PolicyPage;
