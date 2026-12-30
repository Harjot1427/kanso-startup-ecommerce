import { useEffect, useState } from 'react';
import { Ban, CheckCircle2, Eye, Search, X } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../../api/client';
import useStoreConfig from '../../store/useStoreConfig';
import {
  formatCurrency,
  formatDate,
  ORDER_STATUS_STYLES,
  useDebounce,
  useDocumentTitle,
} from '../../utils/helpers';

const AdminCustomersPage = () => {
  useDocumentTitle('Customers — Admin');
  const symbol = useStoreConfig((s) => s.settings.currencySymbol || '₹');

  const [customers, setCustomers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const debouncedSearch = useDebounce(search, 300);

  const [historyModal, setHistoryModal] = useState(null);

  const loadCustomers = async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/admin/customers', {
        params: { search: debouncedSearch || undefined, limit: 30 },
      });
      setCustomers(data.customers || []);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadCustomers();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [debouncedSearch]);

  const handleToggleBlock = async (cust) => {
    try {
      const { data } = await api.patch(`/admin/customers/${cust._id}/block`);
      toast.success(data.message);
      loadCustomers();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const viewCustomerOrders = async (cust) => {
    try {
      const { data } = await api.get(`/admin/customers/${cust._id}/orders`);
      setHistoryModal(data);
    } catch (err) {
      toast.error(err.message);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-serif text-3xl font-medium text-ink">Customers</h1>
        <p className="text-sm text-muted">
          View registered customers, inspect order history, and manage account access.
        </p>
      </div>

      <div className="p-4 rounded-2xl bg-white border border-sand/80">
        <div className="relative max-w-md">
          <Search className="w-4 h-4 text-muted absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by customer name, email, or phone..."
            className="w-full pl-10 pr-4 py-2 rounded-xl bg-cream border border-sand text-sm"
          />
        </div>
      </div>

      <div className="rounded-3xl bg-white border border-sand/80 shadow-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-linen/70 text-xs uppercase text-muted border-b border-sand">
              <tr>
                <th className="py-3.5 px-4">Customer</th>
                <th className="py-3.5 px-4">Joined</th>
                <th className="py-3.5 px-4">Orders</th>
                <th className="py-3.5 px-4">Total Spend</th>
                <th className="py-3.5 px-4">Status</th>
                <th className="py-3.5 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-sand/50">
              {loading ? (
                <tr>
                  <td colSpan={6} className="p-8 text-center text-muted">
                    Loading customers...
                  </td>
                </tr>
              ) : customers.length === 0 ? (
                <tr>
                  <td colSpan={6} className="p-8 text-center text-muted">
                    No customers found.
                  </td>
                </tr>
              ) : (
                customers.map((c) => (
                  <tr key={c._id} className="hover:bg-cream/50">
                    <td className="py-3.5 px-4">
                      <p className="font-medium text-ink">{c.name}</p>
                      <p className="text-xs text-muted">
                        {c.email}
                        {c.phone ? ` · ${c.phone}` : ''}
                      </p>
                    </td>
                    <td className="py-3.5 px-4 text-xs text-muted">{formatDate(c.createdAt)}</td>
                    <td className="py-3.5 px-4 font-medium">{c.orderCount || 0}</td>
                    <td className="py-3.5 px-4 font-semibold text-ink">
                      {formatCurrency(c.totalSpent || 0, symbol)}
                    </td>
                    <td className="py-3.5 px-4">
                      <span
                        className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                          c.isBlocked
                            ? 'bg-red-100 text-red-700'
                            : 'bg-sage-light text-sage'
                        }`}
                      >
                        {c.isBlocked ? 'Blocked' : 'Active'}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      <div className="inline-flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => viewCustomerOrders(c)}
                          className="px-3 py-1.5 rounded-full bg-linen text-xs font-semibold hover:bg-ink hover:text-cream inline-flex items-center gap-1"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          <span>Orders</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleToggleBlock(c)}
                          className={`px-3 py-1.5 rounded-full text-xs font-semibold inline-flex items-center gap-1 ${
                            c.isBlocked
                              ? 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                              : 'bg-red-50 text-red-700 hover:bg-red-100'
                          }`}
                        >
                          {c.isBlocked ? (
                            <>
                              <CheckCircle2 className="w-3.5 h-3.5" /> Unblock
                            </>
                          ) : (
                            <>
                              <Ban className="w-3.5 h-3.5" /> Block
                            </>
                          )}
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Customer Orders History Modal */}
      {historyModal && (
        <div className="fixed inset-0 z-50 bg-ink/50 flex items-center justify-center p-4">
          <div className="bg-white w-full max-w-2xl max-h-[85vh] rounded-3xl shadow-2xl flex flex-col overflow-hidden">
            <div className="px-6 py-4 border-b border-sand flex items-center justify-between">
              <div>
                <h3 className="font-serif text-xl font-medium">{historyModal.customer.name}</h3>
                <p className="text-xs text-muted">{historyModal.customer.email}</p>
              </div>
              <button
                type="button"
                onClick={() => setHistoryModal(null)}
                className="p-2 rounded-full hover:bg-linen"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-6 overflow-y-auto space-y-3">
              {historyModal.orders.length === 0 ? (
                <p className="text-sm text-muted text-center py-8">
                  This customer has not placed any orders yet.
                </p>
              ) : (
                historyModal.orders.map((order) => (
                  <div
                    key={order._id}
                    className="p-4 rounded-2xl bg-cream border border-sand flex items-center justify-between gap-3"
                  >
                    <div>
                      <p className="font-mono text-sm font-bold text-ink">{order.orderNumber}</p>
                      <p className="text-xs text-muted">
                        {formatDate(order.createdAt)} · {order.items.length} item(s)
                      </p>
                    </div>
                    <div className="text-right space-y-1">
                      <p className="font-semibold text-sm">
                        {formatCurrency(order.pricing?.totalAmount, symbol)}
                      </p>
                      <span
                        className={`inline-block px-2 py-0.5 rounded-full border text-[10px] font-semibold capitalize ${
                          ORDER_STATUS_STYLES[order.orderStatus] || ''
                        }`}
                      >
                        {order.orderStatus}
                      </span>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminCustomersPage;
