import {useEffect} from 'react';
import {BrowserRouter, Route, Routes, useLocation} from 'react-router-dom';
import {CartDrawer} from './components/CartDrawer';
import {CompareDrawer} from './components/CompareDrawer';
import {Footer} from './components/Footer';
import {Navbar} from './components/Navbar';
import {QuickViewModal} from './components/QuickViewModal';
import {WhatsAppButton} from './components/WhatsAppButton';
import {StoreProvider, useStore} from './context/StoreContext';
import {AccountPage} from './pages/AccountPage';
import {AdminPage} from './pages/AdminPage';
import {BrandsPage} from './pages/BrandsPage';
import {CartPage} from './pages/CartPage';
import {CheckoutPage} from './pages/CheckoutPage';
import {GuidesPage} from './pages/GuidesPage';
import {HomePage} from './pages/HomePage';
import {NotFoundPage} from './pages/NotFoundPage';
import {PrescriptionPage} from './pages/PrescriptionPage';
import {ProductDetailPage} from './pages/ProductDetailPage';
import {ShopPage} from './pages/ShopPage';
import {TrackOrderPage} from './pages/TrackOrderPage';

function ScrollToTop() {
  const {pathname} = useLocation();
  useEffect(() => {
    window.scrollTo({top: 0, behavior: 'instant'});
  }, [pathname]);
  return null;
}

function StoreShell() {
  const {toast} = useStore();
  return (
    <div className="min-h-screen flex flex-col bg-ivory text-obsidian">
      <ScrollToTop />
      <Navbar />
      <main className="flex-1">
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/shop" element={<ShopPage />} />
          <Route path="/category/:slug" element={<ShopPage />} />
          <Route path="/brand/:slug" element={<ShopPage />} />
          <Route path="/brands" element={<BrandsPage />} />
          <Route path="/product/:slug" element={<ProductDetailPage />} />
          <Route path="/prescription" element={<PrescriptionPage />} />
          <Route path="/cart" element={<CartPage />} />
          <Route path="/checkout" element={<CheckoutPage />} />
          <Route path="/track-order" element={<TrackOrderPage />} />
          <Route path="/guides" element={<GuidesPage />} />
          <Route path="/account" element={<AccountPage />} />
          <Route path="/admin" element={<AdminPage />} />
          <Route path="*" element={<NotFoundPage />} />
        </Routes>
      </main>
      <Footer />
      <CartDrawer />
      <QuickViewModal />
      <CompareDrawer />
      <WhatsAppButton />

      {toast && (
        <div
          role="status"
          className="fixed top-28 right-6 z-50 bg-obsidian text-ivory px-5 py-3 text-xs tracking-wide shadow-lg"
        >
          {toast}
        </div>
      )}
    </div>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <StoreProvider>
        <StoreShell />
      </StoreProvider>
    </BrowserRouter>
  );
}
