import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Clock,
  IndianRupee,
  Package,
  ShoppingCart,
  Users,
} from 'lucide-react';
import api from '../../api/client';
import useStoreConfig from '../../store/useStoreConfig';
import {
  formatCurrency,
  formatDate,
  ORDER_STATUS_STYLES,
  useDocumentTitle,
} from '../../utils/helpers';

const AdminOverviewPage = () => {
  useDocumentTitle('Admin Overview — Kanso Studio');
  const symbol = useStoreConfig((s) => s.settings.currencySymbol || '₹');
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [hoveredBar, setHoveredBar] = useState(null);

  useEffect(() => {
    const loadOverview = async () => {
      try {
        const res = await api.get('/admin/overview');
        setData(res.data);
      } finally {
        setLoading(false);
      }
    };
    loadOverview();
  }, []);

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <div key={i} className="h-28 rounded-2xl skeleton-shimmer" />
          ))}
        </div>
        <div className="h-72 rounded-2xl skeleton-shimmer" />
      </div>
    );
  }

  const stats = data?.stats || {};
  const monthlySales = data?.monthlySales || [];
  const lowStockProducts = data?.lowStockProducts || [];
  const recentOrders = data?.recentOrders || [];
  const maxRevenue = Math.max(1000, ...monthlySales.map((m) => m.revenue));

  const kpis = [
    {
      label: 'Total Revenue',
      value: formatCurrency(stats.totalRevenue, symbol),
      icon: IndianRupee,
      tone: 'bg-emerald-50 text-emerald-700',
    },
    {
      label: 'Total Orders',
      value: stats.totalOrders ?? 0,
      icon: ShoppingCart,
      tone: 'bg-terracotta-light text-terracotta',
    },
    {
      label: 'Total Customers',
      value: stats.totalCustomers ?? 0,
      icon: Users,
      tone: 'bg-sky-50 text-sky-700',
    },
    {
      label: 'Active Products',
      value: stats.totalProducts ?? 0,
      icon: Package,
      tone: 'bg-linen text-ink',
    },
    {
      label: 'Pending Fulfillment',
      value: stats.pendingOrders ?? 0,
      icon: Clock,
      tone: 'bg-amber-50 text-amber-700',
    },
    {
      label: 'Delivered Orders',
      value: stats.deliveredOrders ?? 0,
      icon: CheckCircle2,
      tone: 'bg-sage-light text-sage',
    },
  ];

  return (
    <div className="space-y-8">
      <div>
        <h1 className="font-serif text-3xl font-medium text-ink">Dashboard Overview</h1>
        <p className="text-sm text-muted mt-1">
          Real-time store revenue, inventory health, and order activity.
        </p>
      </div>

      {/* KPI Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5">
        {kpis.map((kpi) => (
          <div
            key={kpi.label}
            className="p-5 rounded-2xl bg-white border border-sand/80 shadow-card flex items-center justify-between"
          >
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-muted">
                {kpi.label}
              </p>
              <p className="text-2xl font-semibold text-ink mt-1.5">{kpi.value}</p>
            </div>
            <div className={`w-11 h-11 rounded-2xl flex items-center justify-center ${kpi.tone}`}>
              <kpi.icon className="w-5 h-5" />
            </div>
          </div>
        ))}
      </div>

      {/* Chart + Low Stock */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Monthly Revenue & Orders Chart */}
        <div className="lg:col-span-8 p-6 rounded-3xl bg-white border border-sand/80 shadow-card space-y-5">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="font-serif text-xl font-medium text-ink">
                Monthly Revenue &amp; Sales
              </h2>
              <p className="text-xs text-muted">Last 6 months excluding cancelled orders</p>
            </div>
            {hoveredBar && (
              <div className="px-3 py-1.5 rounded-xl bg-linen text-xs font-medium text-ink">
                {hoveredBar.label}:{' '}
                <strong>{formatCurrency(hoveredBar.revenue, symbol)}</strong> ({hoveredBar.orders}{' '}
                orders)
              </div>
            )}
          </div>

          <div className="h-64 flex items-end justify-between gap-3 sm:gap-6 pt-6 pb-2 px-2 border-b border-sand">
            {monthlySales.map((m) => {
              const heightPct = Math.max(4, Math.round((m.revenue / maxRevenue) * 100));
              return (
                <div
                  key={m.label}
                  onMouseEnter={() => setHoveredBar(m)}
                  onMouseLeave={() => setHoveredBar(null)}
                  className="flex-1 flex flex-col items-center justify-end h-full group cursor-pointer"
                >
                  <span className="text-[11px] font-medium text-muted mb-1.5 opacity-80 group-hover:opacity-100">
                    {m.orders > 0 ? `${m.orders} ord` : '0'}
                  </span>
                  <div className="w-full max-w-[54px] h-full flex items-end">
                    <div
                      style={{ height: `${heightPct}%` }}
                      className="w-full rounded-t-xl bg-terracotta/85 group-hover:bg-terracotta transition-all duration-300 relative"
                    />
                  </div>
                </div>
              );
            })}
          </div>
          <div className="flex justify-between gap-3 sm:gap-6 px-2 text-xs text-muted font-medium">
            {monthlySales.map((m) => (
              <div key={m.label} className="flex-1 text-center">
                <p className="text-ink">{m.label}</p>
                <p className="text-[11px] text-muted">{formatCurrency(m.revenue, symbol)}</p>
              </div>
            ))}
          </div>
        </div>

        {/* Low Stock Alert */}
        <div className="lg:col-span-4 p-6 rounded-3xl bg-white border border-sand/80 shadow-card flex flex-col">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-amber-600" />
              <h2 className="font-serif text-xl font-medium text-ink">Low-Stock Alerts</h2>
            </div>
            <Link
              to="/admin/products?status=low_stock"
              className="text-xs font-semibold text-terracotta hover:underline"
            >
              Manage
            </Link>
          </div>

          <div className="flex-1 space-y-3 overflow-y-auto max-h-64">
            {lowStockProducts.length === 0 ? (
              <p className="text-sm text-muted py-6 text-center">
                All products are well stocked!
              </p>
            ) : (
              lowStockProducts.map((p) => (
                <div
                  key={p._id}
                  className="flex items-center justify-between gap-3 p-3 rounded-xl bg-cream border border-sand/60"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <img
                      src={p.images?.[0]?.url}
                      alt={p.name}
                      className="w-10 h-10 rounded-lg object-cover bg-linen shrink-0"
                    />
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-ink truncate">{p.name}</p>
                      <p className="text-[11px] text-muted">{p.category?.name}</p>
                    </div>
                  </div>
                  <span
                    className={`px-2.5 py-1 rounded-full text-[11px] font-bold shrink-0 ${
                      p.stock === 0
                        ? 'bg-red-100 text-red-700'
                        : 'bg-amber-100 text-amber-800'
                    }`}
                  >
                    {p.stock} left
                  </span>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {/* Recent Orders */}
      <div className="p-6 rounded-3xl bg-white border border-sand/80 shadow-card space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="font-serif text-xl font-medium text-ink">Recent Orders</h2>
          <Link
            to="/admin/orders"
            className="inline-flex items-center gap-1 text-xs font-semibold text-terracotta hover:underline"
          >
            <span>All orders</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="text-xs uppercase text-muted border-b border-sand">
              <tr>
                <th className="py-3 pr-4">Order #</th>
                <th className="py-3 px-4">Customer</th>
                <th className="py-3 px-4">Date</th>
                <th className="py-3 px-4">Payment</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 pl-4 text-right">Amount</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-sand/50">
              {recentOrders.map((order) => (
                <tr key={order._id} className="hover:bg-cream/60">
                  <td className="py-3.5 pr-4 font-mono font-semibold text-ink">
                    {order.orderNumber}
                  </td>
                  <td className="py-3.5 px-4">
                    <p className="font-medium text-ink">{order.shippingAddress?.fullName}</p>
                    <p className="text-xs text-muted">{order.shippingAddress?.email}</p>
                  </td>
                  <td className="py-3.5 px-4 text-xs text-muted">
                    {formatDate(order.createdAt)}
                  </td>
                  <td className="py-3.5 px-4 text-xs uppercase font-medium">
                    {order.paymentMethod} ({order.paymentStatus})
                  </td>
                  <td className="py-3.5 px-4">
                    <span
                      className={`px-2.5 py-0.5 rounded-full border text-[11px] font-semibold capitalize ${
                        ORDER_STATUS_STYLES[order.orderStatus] || 'bg-linen text-ink'
                      }`}
                    >
                      {order.orderStatus}
                    </span>
                  </td>
                  <td className="py-3.5 pl-4 text-right font-semibold text-ink">
                    {formatCurrency(order.pricing?.totalAmount, symbol)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default AdminOverviewPage;
