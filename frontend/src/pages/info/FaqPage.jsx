import { useState } from 'react';
import { ChevronDown } from 'lucide-react';
import useStoreConfig from '../../store/useStoreConfig';
import { formatCurrency, useDocumentTitle } from '../../utils/helpers';

const FaqPage = () => {
  const { settings } = useStoreConfig();
  useDocumentTitle(`Frequently Asked Questions — ${settings.storeName || 'Kanso Studio'}`);
  const [openIdx, setOpenIdx] = useState(0);
  const symbol = settings.currencySymbol || '₹';

  const faqs = [
    {
      q: 'How long does shipping take across India?',
      a: `Orders are dispatched within 24–48 business hours from our Bengaluru studio. Metro cities typically receive delivery within 2–4 business days; other locations within 4–7 days.`,
    },
    {
      q: 'What are your shipping charges?',
      a: `Shipping is complimentary on all orders above ${formatCurrency(
        settings.freeShippingThreshold,
        symbol
      )}. For orders below that amount, a flat shipping charge of ${formatCurrency(
        settings.shippingCharge,
        symbol
      )} applies.`,
    },
    {
      q: 'Which payment methods do you accept?',
      a: `We accept UPI, Credit & Debit Cards, NetBanking, and Wallets via Razorpay${
        settings.codEnabled ? ', as well as Cash on Delivery (COD)' : ''
      }.`,
    },
    {
      q: 'How do I cancel an order or download my invoice?',
      a: 'Sign in to your Account > Orders tab. You can cancel pending or confirmed orders directly, request cancellation for processing orders, and download a tax invoice PDF for every order.',
    },
    {
      q: 'What is your return & damaged-item policy?',
      a: 'Unused items in original packaging are eligible for a 14-day return or exchange. If any ceramic or fragile piece arrives damaged in transit, send us a photo within 48 hours for an immediate replacement.',
    },
  ];

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-14 space-y-8">
      <div>
        <span className="text-xs font-semibold uppercase tracking-widest text-terracotta">
          Support Center
        </span>
        <h1 className="font-serif text-4xl font-medium text-ink mt-1">
          Frequently Asked Questions
        </h1>
      </div>

      <div className="space-y-3">
        {faqs.map((item, idx) => (
          <div key={item.q} className="rounded-2xl bg-white border border-sand overflow-hidden">
            <button
              type="button"
              onClick={() => setOpenIdx(openIdx === idx ? -1 : idx)}
              className="w-full px-6 py-4 text-left flex items-center justify-between gap-4 font-medium text-ink"
            >
              <span>{item.q}</span>
              <ChevronDown
                className={`w-4 h-4 text-muted transition-transform shrink-0 ${
                  openIdx === idx ? 'rotate-180' : ''
                }`}
              />
            </button>
            {openIdx === idx && (
              <div className="px-6 pb-5 text-sm text-muted leading-relaxed border-t border-sand/50 pt-3">
                {item.a}
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
};

export default FaqPage;
