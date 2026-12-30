import { Suspense } from 'react';
import { Outlet } from 'react-router-dom';
import Navbar from './Navbar';
import Footer from './Footer';
import CartDrawer from '../cart/CartDrawer';
import { PageLoader } from '../common/Skeletons';

const StoreLayout = () => (
  <div className="min-h-screen flex flex-col bg-cream text-ink">
    <Navbar />
    <CartDrawer />
    <main className="flex-1">
      <Suspense fallback={<PageLoader />}>
        <Outlet />
      </Suspense>
    </main>
    <Footer />
  </div>
);

export default StoreLayout;
