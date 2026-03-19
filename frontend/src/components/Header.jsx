import React from 'react';
import { useNavigate } from 'react-router-dom';

const Header = ({ user, onLogout, mode = 'app' }) => {
  const navigate = useNavigate();
  const isMarketing = mode === 'marketing';

  return (
    <header className="header-bar">
      <div className="header-container">
        <button type="button" className="header-logo header-logo-button" onClick={() => navigate(isMarketing ? '/' : '/dashboard')}>
          <h1 className="logo-text">Meet Fusion</h1>
          <p className="logo-subtitle">Powered by TSAR IT SERVICES</p>
        </button>
        <nav className="header-nav">
          {isMarketing ? (
            <>
              <button type="button" className="nav-link" onClick={() => document.getElementById('product-highlights')?.scrollIntoView({ behavior: 'smooth' })}>
                Features
              </button>
              <button type="button" className="nav-link" onClick={() => document.getElementById('privacy-controls')?.scrollIntoView({ behavior: 'smooth' })}>
                Privacy
              </button>
              <button type="button" className="ghost-action" onClick={() => navigate('/login')}>
                Sign in
              </button>
              <button type="button" className="primary-action" onClick={() => navigate(user?.role === 'SUPER_ADMIN' ? '/admin' : user ? '/dashboard' : '/login')}>
                {user ? 'Open workspace' : 'Launch workspace'}
              </button>
            </>
          ) : (
            <>
              <button type="button" className="nav-link" onClick={() => navigate('/dashboard')}>
                Dashboard
              </button>
              {user?.role === 'SUPER_ADMIN' && (
                <button type="button" className="nav-link" onClick={() => navigate('/admin')}>
                  Admin Console
                </button>
              )}
              <span className="nav-separator">|</span>
              <button type="button" className="nav-link" onClick={onLogout}>
                Log out
              </button>
            </>
          )}
        </nav>
      </div>
    </header>
  );
};

export default Header;
