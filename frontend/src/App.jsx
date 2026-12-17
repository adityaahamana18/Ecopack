import { lazy, Suspense } from 'react';
import { Route, Routes } from 'react-router-dom';
import ProtectedRoute from './components/auth/ProtectedRoute.jsx';
import SiteFooter from './components/layout/SiteFooter.jsx';
import SiteHeader from './components/layout/SiteHeader.jsx';
import LoginPage from './pages/auth/LoginPage.jsx';
import RegisterPage from './pages/auth/RegisterPage.jsx';
import CartPage from './pages/customer/CartPage.jsx';
import CheckoutPage from './pages/customer/CheckoutPage.jsx';
import BrandingPage from './pages/customer/BrandingPage.jsx';
import HomePage from './pages/customer/HomePage.jsx';
import PackagingAssistantPage from './pages/customer/PackagingAssistantPage.jsx';
import OrderDetailPage from './pages/customer/OrderDetailPage.jsx';
import OrdersPage from './pages/customer/OrdersPage.jsx';
import ProductCataloguePage from './pages/customer/ProductCataloguePage.jsx';
import ProductDetailPage from './pages/customer/ProductDetailPage.jsx';
import QuotationDetailPage from './pages/customer/QuotationDetailPage.jsx';
import QuotationRequestPage from './pages/customer/QuotationRequestPage.jsx';
import QuotationsPage from './pages/customer/QuotationsPage.jsx';
import PreviewPage from './pages/PreviewPage.jsx';

const AdminDashboardPage = lazy(() => import('./pages/admin/AdminDashboardPage.jsx'));

function App() {
  return (
    <div className="app-shell">
      <SiteHeader />
      <main>
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/products" element={<ProductCataloguePage />} />
          <Route path="/products/:slug" element={<ProductDetailPage />} />
          <Route path="/cart" element={<CartPage />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />
          <Route path="/assistant" element={<ProtectedRoute><PackagingAssistantPage /></ProtectedRoute>} />
          <Route path="/branding" element={<ProtectedRoute><BrandingPage /></ProtectedRoute>} />
          <Route path="/admin/*" element={<ProtectedRoute role="admin"><Suspense fallback={<div className="auth-loading" role="status">Loading admin workspace…</div>}><AdminDashboardPage /></Suspense></ProtectedRoute>} />
          <Route path="/checkout" element={<ProtectedRoute><CheckoutPage /></ProtectedRoute>} />
          <Route path="/quotations/new" element={<ProtectedRoute><QuotationRequestPage /></ProtectedRoute>} />
          <Route path="/account/orders" element={<ProtectedRoute><OrdersPage /></ProtectedRoute>} />
          <Route path="/account/orders/:orderNumber" element={<ProtectedRoute><OrderDetailPage /></ProtectedRoute>} />
          <Route path="/account/quotations" element={<ProtectedRoute><QuotationsPage /></ProtectedRoute>} />
          <Route path="/account/quotations/:quotationNumber" element={<ProtectedRoute><QuotationDetailPage /></ProtectedRoute>} />
          <Route path="*" element={<PreviewPage message="This page is not available yet." />} />
        </Routes>
      </main>
      <SiteFooter />
    </div>
  );
}

export default App;
