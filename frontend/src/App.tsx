import React, { useState, useEffect, useCallback } from 'react';
import { useAuth } from './context/AuthContext';
import { useFeatures } from './hooks/useFeatures';
import { Navbar } from './components/Navbar';
import { ProductCard } from './components/ProductCard';
import { CheckoutModal } from './components/CheckoutModal';
import { DebugPanel } from './components/DebugPanel';
import { WarningBanner } from './components/WarningBanner';
import { LoginPage } from './pages/LoginPage';
import { RegisterPage } from './pages/RegisterPage';
import { MOCK_PRODUCTS } from './data/mockProducts';
import { Product } from './types/feature';
import { ShoppingBag, Sparkles, Sliders, ShieldCheck } from 'lucide-react';

type RoutePath = '/' | '/login' | '/register';

function normalizePath(pathname: string): RoutePath {
  if (pathname === '/login') return '/login';
  if (pathname === '/register') return '/register';
  return '/';
}

export function App() {
  const { user, token, isInitializing, logout } = useAuth();
  const [route, setRoute] = useState<RoutePath>(() => normalizePath(window.location.pathname));

  const navigate = useCallback((nextPath: RoutePath, replace = false) => {
    if (window.location.pathname !== nextPath) {
      if (replace) {
        window.history.replaceState(null, '', nextPath);
      } else {
        window.history.pushState(null, '', nextPath);
      }
    }
    setRoute(nextPath);
  }, []);

  useEffect(() => {
    const onPopState = () => setRoute(normalizePath(window.location.pathname));
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  // Route protection redirects
  useEffect(() => {
    if (isInitializing) return;
    if (!user && route === '/') {
      navigate('/login', true);
    } else if (user && (route === '/login' || route === '/register')) {
      navigate('/', true);
    }
  }, [isInitializing, user, route, navigate]);

  const {
    features,
    environment,
    isConnected,
    isLoading,
    error,
    lastFetched,
    getFeature,
    refreshFeatures,
  } = useFeatures(user, token);

  const darkMode = user ? getFeature('dark-mode', false) : false;
  const newCheckout = user ? getFeature('new-checkout', false) : false;
  const discount30 = user ? getFeature('discount-30', false) : false;

  const [cart, setCart] = useState<Product[]>([]);
  const [isCheckoutOpen, setIsCheckoutOpen] = useState(false);
  const [isDebugOpen, setIsDebugOpen] = useState(false);

  useEffect(() => {
    if (user && darkMode) {
      document.body.classList.add('dark-theme');
    } else {
      document.body.classList.remove('dark-theme');
    }
  }, [user, darkMode]);

  const handleAddToCart = (product: Product) => {
    setCart((prev) => {
      const exists = prev.some((item) => item.id === product.id);
      if (exists) {
        return prev.filter((item) => item.id !== product.id);
      }
      return [...prev, product];
    });
  };

  const handleClearCart = () => {
    setCart([]);
  };

  const handleLogout = async () => {
    setIsDebugOpen(false);
    setIsCheckoutOpen(false);
    setCart([]);
    await logout();
    navigate('/login', true);
  };

  if (isInitializing) {
    return (
      <div className="auth-page">
        <div className="auth-card" style={{ textAlign: 'center' }}>
          <p>Loading DemoStore session...</p>
        </div>
      </div>
    );
  }

  if (!user) {
    if (route === '/register') {
      return <RegisterPage onNavigateLogin={() => navigate('/login')} />;
    }
    return <LoginPage onNavigateRegister={() => navigate('/register')} />;
  }

  return (
    <div className={`app-container ${darkMode ? 'theme-dark' : 'theme-light'}`}>
      <WarningBanner error={error} onRefresh={refreshFeatures} isLoading={isLoading} />

      <Navbar
        cartCount={cart.length}
        onOpenCart={() => setIsCheckoutOpen(true)}
        onOpenDebug={() => setIsDebugOpen(true)}
        darkMode={darkMode}
        isConnected={isConnected}
        environment={environment}
        user={user}
        onLogout={handleLogout}
      />

      <section className="hero-section">
        <div className="hero-container">
          <div className="hero-badge">
            <Sparkles size={14} /> Smart Feature Release Management Demo
          </div>
          <h1 className="hero-title">
            Modern Tech Gear, <br />
            <span className="gradient-text">Feature Flag Driven</span>
          </h1>
          <p className="hero-subtitle">
            Experience real-time configuration changes powered by an environment-scoped SDK API.
            Toggle themes, checkout flows, and UI elements directly from your Rollout dashboard.
          </p>
          <div className="hero-actions">
            <button className="btn-primary" onClick={() => setIsCheckoutOpen(true)}>
              <ShoppingBag size={18} />
              View Shopping Cart ({cart.length})
            </button>
            <button className="btn-secondary" onClick={() => setIsDebugOpen(true)}>
              <Sliders size={18} />
              Open Feature Console
            </button>
          </div>
        </div>
      </section>

      <section className="flag-demo-bar">
        <div className="flag-bar-container">
          <div className="flag-indicator">
            <span className="flag-key">dark-mode:</span>
            <span className={`flag-value ${darkMode ? 'on' : 'off'}`}>
              {darkMode ? '🌙 ENABLED (Dark Theme)' : '☀️ DISABLED (Light Theme)'}
            </span>
          </div>

          <div className="flag-indicator">
            <span className="flag-key">new-checkout:</span>
            <span className={`flag-value ${newCheckout ? 'on' : 'off'}`}>
              {newCheckout ? '✨ ENABLED (New Express Checkout)' : '📦 DISABLED (Classic Checkout)'}
            </span>
          </div>

          <button className="flag-refresh-link" onClick={refreshFeatures} disabled={isLoading}>
            Refresh Flags ↻
          </button>
        </div>
      </section>

      <main className="catalog-section" id="products">
        <div className="section-header">
          <h2>Featured Products</h2>
          <p>Explore high-end gadgets while testing flag evaluations</p>
        </div>

        <div className="products-grid">
          {MOCK_PRODUCTS.map((product) => (
            <ProductCard
              key={product.id}
              product={product}
              onAddToCart={handleAddToCart}
              isInCart={cart.some((item) => item.id === product.id)}
            />
          ))}
        </div>
      </main>

      <CheckoutModal
        isOpen={isCheckoutOpen}
        onClose={() => setIsCheckoutOpen(false)}
        cartItems={cart}
        newCheckoutEnabled={newCheckout}
        discountEnabled={discount30}
        onClearCart={handleClearCart}
      />

      <DebugPanel
        isOpen={isDebugOpen}
        onClose={() => setIsDebugOpen(false)}
        environment={environment}
        isConnected={isConnected}
        features={features}
        lastFetched={lastFetched}
        onRefresh={() => refreshFeatures()}
        isLoading={isLoading}
        error={error}
        darkMode={darkMode}
        newCheckout={newCheckout}
        user={user}
      />

      <footer className="footer">
        <div className="footer-container">
          <div className="footer-brand">
            <h3>DemoStore</h3>
            <p>Smart Feature Release Management SDK Demo Application</p>
          </div>
          <div className="footer-meta">
            <div className="meta-badge">
              <ShieldCheck size={16} /> Backend SDK Key Guarded
            </div>
            <span>Backend Port: 5001 | Frontend Port: 5173</span>
          </div>
        </div>
      </footer>
    </div>
  );
}

export default App;
