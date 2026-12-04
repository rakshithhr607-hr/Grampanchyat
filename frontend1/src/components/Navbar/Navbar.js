import React, { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Menu, X } from 'lucide-react';
import './Navbar.css';
import { API_BASE_URL, clearStoredAuth, getStoredToken, getStoredUser, isOfficialUser } from '../../utils/api';
import { useLanguage } from '../../i18n/LanguageContext';
import { LANGUAGE_OPTIONS } from '../../i18n/translations';

import EmblemOfIndia from '../../assets/2.jpg';
import KarnatakaEmblem from '../../assets/karnataka-emblem.png';
import AmritMahotsavLogo from '../../assets/3.jpg';
import GramConnectLogo from '../../assets/karnataka-emblem.png';

const Navbar = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { language, setLanguage, t } = useLanguage();
  const [token, setToken] = useState(getStoredToken());
  const [currentUser, setCurrentUser] = useState(getStoredUser());
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const official = isOfficialUser(currentUser);

  useEffect(() => {
    const syncAuth = () => {
      setToken(getStoredToken());
      setCurrentUser(getStoredUser());
    };
    syncAuth();
    setMobileMenuOpen(false);
    window.addEventListener('gramconnect-auth-changed', syncAuth);
    window.addEventListener('storage', syncAuth);
    return () => {
      window.removeEventListener('gramconnect-auth-changed', syncAuth);
      window.removeEventListener('storage', syncAuth);
    };
  }, [location.pathname]);

  const handleProtectedClick = (path) => {
    setMobileMenuOpen(false);
    if (!token) {
      alert(t('nav.loginRequiredAlert'));
      navigate('/login');
    } else {
      navigate(path);
    }
  };

  const handleLogout = async () => {
    setMobileMenuOpen(false);
    try {
      await fetch(`${API_BASE_URL}/api/auth/logout`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });
    } catch (error) {
      console.error('Logout failed:', error);
    } finally {
      clearStoredAuth();
      navigate('/login');
    }
  };

  return (
    <div className="navbar-container">
      {/* Government Header Section */}
      <div className="government-header">
        <div className="header-content">
          <div className="left-logo">
            <img src={EmblemOfIndia} alt="Government Emblem" className="govt-logo" />
          </div>

          <div className="header-text">
            <div className="hindi-text">{t('gov.regionalTitle')}</div>
            <div className="english-title">
              <strong>{t('gov.englishTitle')}</strong>
            </div>
            <div className="state-name">{t('gov.stateName')}</div>
          </div>

          <div className="right-logo">
            <img src={KarnatakaEmblem} alt="Karnataka Government Emblem (Gandaberunda)" className="govt-logo karnataka-emblem" />
            <img src={AmritMahotsavLogo} alt="Azadi Ka Amrit Mahotsav" className="amrit-logo" />
          </div>
        </div>
      </div>

      {/* Main Navigation */}
      <div className="main-navbar">
        <div className="navbar-top-row">
          <div className="navbar-brand">
            <div className="logo-icon">
              <img src={GramConnectLogo} alt="Karnataka Government Emblem" width="40" height="40" />
            </div>
            <div className="logo-text">
              <h1>GramConnect</h1>
              <p>Digital Grampanchayat Portal</p>
            </div>
          </div>

          <button
            type="button"
            className="mobile-menu-toggle"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileMenuOpen}
          >
            {mobileMenuOpen ? <X size={22} /> : <Menu size={22} />}
          </button>
        </div>

        <div className={`navbar-collapse ${mobileMenuOpen ? 'open' : ''}`}>
          <div className="navbar-center">
            <div className="navbar-links">
              <Link to="/" onClick={() => setMobileMenuOpen(false)}>{t('nav.home')}</Link>
              <span className="clickable-link" onClick={() => handleProtectedClick('/services')}>{t('nav.services')}</span>
              {token && !official && (
                <span className="clickable-link" onClick={() => handleProtectedClick('/complaints')}>{t('nav.complaint')}</span>
              )}
              {token && official && (
                <>
                  <span className="clickable-link" onClick={() => handleProtectedClick('/admin/admindashboard')}>{t('nav.dashboard')}</span>
                  <span className="clickable-link" onClick={() => handleProtectedClick('/admin/complaints')}>{t('nav.manageComplaints')}</span>
                </>
              )}
              <span className="clickable-link" onClick={() => handleProtectedClick('/schemes')}>{t('nav.schemes')}</span>
              <span className="clickable-link" onClick={() => handleProtectedClick('/notice-board')}>{t('nav.noticeBoard')}</span>
              <span className="clickable-link" onClick={() => handleProtectedClick('/contact')}>{t('nav.contact')}</span>
            </div>
          </div>

          <div className="navbar-actions">
            <select
              className="language-selector"
              aria-label="Language"
              value={language}
              onChange={(e) => setLanguage(e.target.value)}
            >
              {LANGUAGE_OPTIONS.map((opt) => (
                <option key={opt.code} value={opt.code}>
                  {opt.label}
                </option>
              ))}
            </select>

            <div className="auth-buttons">
              {!token ? (
                <>
                  <button className="login-btn" onClick={() => { setMobileMenuOpen(false); navigate('/login'); }}>{t('nav.login')}</button>
                  <button className="register-btn" onClick={() => { setMobileMenuOpen(false); navigate('/register'); }}>{t('nav.register')}</button>
                </>
              ) : (
                <button className="logout-btn" onClick={handleLogout}>{t('nav.logout')}</button>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Navbar;
