import { useState } from 'react';
import { Building2, CheckCircle2, CreditCard, Lock, Smartphone, Wallet, X, AlertTriangle } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../../api/client';
import { formatCurrency } from '../../utils/helpers';

const BANKS = ['HDFC Bank', 'ICICI Bank', 'State Bank of India', 'Axis Bank', 'Kotak Mahindra'];
const WALLETS = ['Amazon Pay', 'Paytm Wallet', 'Mobikwik', 'Freecharge'];

const SandboxPaymentModal = ({
  open,
  order,
  razorpayOrder,
  initialMethod = 'upi',
  storeName = 'Kanso Studio',
  symbol = '₹',
  onSuccess,
  onFailure,
  onClose,
}) => {
  const [activeTab, setActiveTab] = useState(
    ['upi', 'card', 'netbanking', 'wallet'].includes(initialMethod) ? initialMethod : 'upi'
  );
  const [upiId, setUpiId] = useState('customer@okhdfcbank');
  const [cardNumber, setCardNumber] = useState('4111 1111 1111 1111');
  const [cardExpiry, setCardExpiry] = useState('12/28');
  const [cardCvv, setCardCvv] = useState('123');
  const [selectedBank, setSelectedBank] = useState(BANKS[0]);
  const [selectedWallet, setSelectedWallet] = useState(WALLETS[0]);
  const [processing, setProcessing] = useState(false);

  if (!open || !order || !razorpayOrder) return null;

  const submitSandboxOutcome = async (outcome) => {
    setProcessing(true);
    try {
      const { data } = await api.post('/payments/sandbox/verify', {
        orderId: order._id,
        razorpayOrderId: razorpayOrder.id,
        outcome,
        method: activeTab,
        failureReason:
          outcome === 'failure'
            ? `Simulated ${activeTab.toUpperCase()} authorization failure`
            : undefined,
      });
      onSuccess(data.order);
    } catch (err) {
      if (outcome === 'failure') {
        onFailure(err.message);
      } else {
        toast.error(err.message);
      }
    } finally {
      setProcessing(false);
    }
  };

  const tabs = [
    { id: 'upi', label: 'UPI', icon: Smartphone },
    { id: 'card', label: 'Card', icon: CreditCard },
    { id: 'netbanking', label: 'NetBanking', icon: Building2 },
    { id: 'wallet', label: 'Wallet', icon: Wallet },
  ];

  return (
    <div className="fixed inset-0 z-50 bg-ink/55 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-white w-full max-w-md rounded-3xl shadow-2xl border border-sand overflow-hidden">
        {/* Header */}
        <div className="bg-ink text-cream px-6 py-4 flex items-center justify-between">
          <div>
            <p className="text-[11px] uppercase tracking-widest text-terracotta font-semibold">
              Razorpay Test Sandbox
            </p>
            <h3 className="font-serif text-lg font-medium text-white">{storeName}</h3>
            <p className="text-xs text-cream/75">
              Order {order.orderNumber} · {formatCurrency(order.pricing.totalAmount, symbol)}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-full hover:bg-white/10 text-cream"
            aria-label="Close payment window"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Method Tabs */}
        <div className="grid grid-cols-4 border-b border-sand bg-cream">
          {tabs.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setActiveTab(t.id)}
              className={`py-3 flex flex-col items-center gap-1 text-[11px] font-semibold border-b-2 transition-colors ${
                activeTab === t.id
                  ? 'border-terracotta text-terracotta bg-white'
                  : 'border-transparent text-muted hover:text-ink'
              }`}
            >
              <t.icon className="w-4 h-4" />
              <span>{t.label}</span>
            </button>
          ))}
        </div>

        {/* Form Body */}
        <div className="p-6 space-y-4">
          {activeTab === 'upi' && (
            <div className="space-y-3">
              <label className="block text-xs font-semibold text-ink">
                Enter UPI ID (GPay, PhonePe, Paytm, BHIM)
              </label>
              <input
                type="text"
                value={upiId}
                onChange={(e) => setUpiId(e.target.value)}
                placeholder="yourname@okaxis"
                className="w-full px-4 py-2.5 rounded-xl bg-cream border border-sand text-sm"
              />
              <div className="flex flex-wrap gap-2">
                {['GPay', 'PhonePe', 'Paytm', 'BHIM'].map((app) => (
                  <span
                    key={app}
                    className="px-3 py-1 rounded-full bg-linen text-xs font-medium text-ink"
                  >
                    {app}
                  </span>
                ))}
              </div>
            </div>
          )}

          {activeTab === 'card' && (
            <div className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-ink mb-1">
                  Test Card Number
                </label>
                <input
                  type="text"
                  value={cardNumber}
                  onChange={(e) => setCardNumber(e.target.value)}
                  className="w-full px-4 py-2.5 rounded-xl bg-cream border border-sand text-sm font-mono"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-ink mb-1">Expiry</label>
                  <input
                    type="text"
                    value={cardExpiry}
                    onChange={(e) => setCardExpiry(e.target.value)}
                    className="w-full px-4 py-2.5 rounded-xl bg-cream border border-sand text-sm font-mono"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-ink mb-1">CVV</label>
                  <input
                    type="password"
                    maxLength={4}
                    value={cardCvv}
                    onChange={(e) => setCardCvv(e.target.value)}
                    className="w-full px-4 py-2.5 rounded-xl bg-cream border border-sand text-sm font-mono"
                  />
                </div>
              </div>
            </div>
          )}

          {activeTab === 'netbanking' && (
            <div className="space-y-2">
              <label className="block text-xs font-semibold text-ink">Select Your Bank</label>
              <div className="grid grid-cols-1 gap-2 max-h-44 overflow-y-auto">
                {BANKS.map((bank) => (
                  <button
                    key={bank}
                    type="button"
                    onClick={() => setSelectedBank(bank)}
                    className={`px-4 py-2.5 rounded-xl border text-left text-xs font-medium ${
                      selectedBank === bank
                        ? 'border-terracotta bg-terracotta-light/40 text-ink'
                        : 'border-sand text-muted hover:border-ink/40'
                    }`}
                  >
                    {bank}
                  </button>
                ))}
              </div>
            </div>
          )}

          {activeTab === 'wallet' && (
            <div className="space-y-2">
              <label className="block text-xs font-semibold text-ink">Choose Mobile Wallet</label>
              <div className="grid grid-cols-2 gap-2">
                {WALLETS.map((w) => (
                  <button
                    key={w}
                    type="button"
                    onClick={() => setSelectedWallet(w)}
                    className={`px-3 py-2.5 rounded-xl border text-xs font-medium ${
                      selectedWallet === w
                        ? 'border-terracotta bg-terracotta-light/40 text-ink'
                        : 'border-sand text-muted hover:border-ink/40'
                    }`}
                  >
                    {w}
                  </button>
                ))}
              </div>
            </div>
          )}

          <p className="text-[11px] text-muted bg-linen/70 p-3 rounded-xl flex items-start gap-2">
            <Lock className="w-3.5 h-3.5 text-sage shrink-0 mt-0.5" />
            <span>
              Dev Sandbox Mode: Razorpay keys are not set in backend/.env, so you can test both
              successful verification and failure retry below.
            </span>
          </p>

          <div className="space-y-2 pt-1">
            <button
              type="button"
              disabled={processing}
              onClick={() => submitSandboxOutcome('success')}
              className="w-full py-3.5 rounded-full bg-ink text-cream text-sm font-semibold hover:bg-terracotta transition-colors inline-flex items-center justify-center gap-2 disabled:opacity-50"
            >
              <CheckCircle2 className="w-4 h-4" />
              <span>
                {processing
                  ? 'Authorizing...'
                  : `Pay ${formatCurrency(order.pricing.totalAmount, symbol)}`}
              </span>
            </button>
            <button
              type="button"
              disabled={processing}
              onClick={() => submitSandboxOutcome('failure')}
              className="w-full py-2.5 rounded-full border border-red-200 text-red-700 text-xs font-semibold hover:bg-red-50 transition-colors inline-flex items-center justify-center gap-1.5 disabled:opacity-50"
            >
              <AlertTriangle className="w-3.5 h-3.5" />
              <span>Simulate Payment Failure (Test Retry Flow)</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default SandboxPaymentModal;
