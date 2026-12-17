import { useEffect, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Activity, Boxes, ClipboardList, PackageSearch, RefreshCw, ShieldAlert, Users } from 'lucide-react';
import { Link } from 'react-router-dom';
import AdminInventoryPanel from '../../components/admin/AdminInventoryPanel.jsx';
import AdminOrdersPanel from '../../components/admin/AdminOrdersPanel.jsx';
import AdminProductsPanel from '../../components/admin/AdminProductsPanel.jsx';
import AdminQuotationsPanel from '../../components/admin/AdminQuotationsPanel.jsx';
import { fetchAdminDashboard } from '../../services/adminService.js';

const currency = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  maximumFractionDigits: 0,
});

const TABS = [
  { id: 'overview', label: 'Overview', icon: Activity },
  { id: 'products', label: 'Products & categories', icon: Boxes },
  { id: 'orders', label: 'Orders', icon: ClipboardList },
  { id: 'quotations', label: 'Quotations', icon: PackageSearch },
  { id: 'inventory', label: 'Inventory', icon: Boxes },
];

function OverviewPanel() {
  const [dashboard, setDashboard] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [retry, setRetry] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError('');
    fetchAdminDashboard({ signal: controller.signal })
      .then((response) => setDashboard(response.data))
      .catch((requestError) => {
        if (requestError.name !== 'CanceledError') {
          setError(requestError.response?.data?.message || 'Dashboard analytics could not be loaded.');
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [retry]);

  if (loading) return <div className="admin-panel-state" role="status">Loading dashboard metrics…</div>;
  if (error || !dashboard) {
    return (
      <div className="admin-panel-error" role="alert">
        <ShieldAlert size={18} /><span>{error || 'Dashboard data is unavailable.'}</span>
        <button type="button" onClick={() => setRetry((value) => value + 1)}><RefreshCw size={14} /> Retry</button>
      </div>
    );
  }

  const metrics = [
    { label: 'Order requests', value: dashboard.metrics.totalOrders, icon: ClipboardList },
    { label: 'Customers', value: dashboard.metrics.totalCustomers, icon: Users },
    { label: 'Active products', value: dashboard.metrics.totalProducts, icon: Boxes },
    { label: 'Pending requests', value: dashboard.metrics.pendingOrders, icon: PackageSearch },
  ];

  return (
    <div className="admin-overview">
      <div className="admin-metric-grid">
        {metrics.map(({ label, value, icon: Icon }) => (
          <article className="admin-metric-card" key={label}>
            <span><Icon size={17} /></span>
            <small>{label}</small>
            <strong>{value.toLocaleString('en-IN')}</strong>
          </article>
        ))}
      </div>

      <div className="admin-analytics-grid">
        <section className="admin-card admin-chart-card">
          <div className="admin-card-heading">
            <div><h2>Order-request activity</h2><p>Monthly requests and estimated request value</p></div>
          </div>
          <div className="admin-chart">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={dashboard.monthlyOrderRequests} margin={{ top: 10, right: 12, left: 0, bottom: 0 }}>
                <CartesianGrid stroke="#e9eee8" strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="label" axisLine={false} tickLine={false} tick={{ fill: '#7d897f', fontSize: 10 }} />
                <YAxis yAxisId="orders" allowDecimals={false} axisLine={false} tickLine={false} tick={{ fill: '#7d897f', fontSize: 9 }} />
                <YAxis yAxisId="value" orientation="right" axisLine={false} tickLine={false} tick={{ fill: '#7d897f', fontSize: 8 }} tickFormatter={(value) => `₹${Math.round(value / 1000)}k`} />
                <Tooltip formatter={(value, name) => (
                  name === 'estimatedRequestedValue'
                    ? [currency.format(value), 'Estimated request value']
                    : [value, 'Order requests']
                )} />
                <Bar yAxisId="orders" dataKey="orderRequests" fill="#579566" radius={[4, 4, 0, 0]} maxBarSize={27} />
                <Bar yAxisId="value" dataKey="estimatedRequestedValue" fill="#b9d1b5" radius={[4, 4, 0, 0]} maxBarSize={27} />
              </BarChart>
            </ResponsiveContainer>
          </div>
          <div className="admin-chart-legend">
            <span><i className="admin-legend-orders" />Order requests</span>
            <span><i className="admin-legend-value" />Estimated request value</span>
          </div>
          <p className="admin-analytics-disclaimer">{dashboard.analyticsNotice}</p>
        </section>

        <section className="admin-card admin-recent-card">
          <div className="admin-card-heading"><div><h2>Recent orders</h2><p>Latest customer requests</p></div></div>
          {dashboard.recentOrders.length === 0 ? (
            <p className="admin-empty-note">No order requests have been submitted.</p>
          ) : (
            <div className="admin-recent-list">
              {dashboard.recentOrders.map((order) => (
                <article key={order._id}>
                  <div><strong>{order.orderNumber}</strong><span>{order.userId?.businessName || order.deliveryAddress.businessName}</span></div>
                  <span className={`record-status status-${order.status.toLowerCase()}`}>{order.status}</span>
                </article>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}

function AdminDashboardPage() {
  const [activeTab, setActiveTab] = useState('overview');

  return (
    <section className="admin-page">
      <div className="container">
        <div className="admin-breadcrumb"><Link to="/">EcoPack</Link><span>/</span><span>Admin</span></div>
        <div className="admin-heading">
          <div><span className="eyebrow"><span className="eyebrow-line" /> Operations workspace</span><h1>Admin dashboard</h1><p>Manage catalogue listings and customer sourcing requests.</p></div>
          <span className="admin-mode-note">Administrator access</span>
        </div>
        <nav className="admin-tabs" aria-label="Admin sections">
          {TABS.map(({ id, label, icon: Icon }) => (
            <button type="button" key={id} aria-pressed={activeTab === id} className={activeTab === id ? 'is-active' : ''} onClick={() => setActiveTab(id)}>
              <Icon size={15} />{label}
            </button>
          ))}
        </nav>
        {activeTab === 'overview' && <OverviewPanel />}
        {activeTab === 'products' && <AdminProductsPanel />}
        {activeTab === 'orders' && <AdminOrdersPanel />}
        {activeTab === 'quotations' && <AdminQuotationsPanel />}
        {activeTab === 'inventory' && <AdminInventoryPanel />}
      </div>
    </section>
  );
}

export default AdminDashboardPage;
