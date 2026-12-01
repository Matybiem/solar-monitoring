import { Link, useLocation } from 'react-router-dom';
import { useState } from 'react';
import { Menu, X, Home, ChartLine, Cloud, Cpu, User } from 'lucide-react';

const navItems = [
  { path: '/', label: 'Dashboard', icon: <Home className="nav-icon" /> },
  { path: '/historical', label: 'Histórico', icon: <ChartLine className="nav-icon" /> },
  { path: '/device-status', label: 'Dispositivo', icon: <Cpu className="nav-icon" /> },
  { path: '/weather', label: 'Clima', icon: <Cloud className="nav-icon" /> },
  { path: '/settings', label: 'Configuración', icon: <User className="nav-icon" /> }
];

export function Navigation() {
  const location = useLocation();
  const [isOpen, setIsOpen] = useState(false);

  return (
    <nav className="app-nav">
      <div className="page-container">
        <div className="nav-bar">
          <div className="nav-brand">
            <div className="nav-logo">
              <span className="nav-logo-text">S</span>
            </div>
            <span className="nav-title">Solar Monitoring</span>
          </div>
          
          <div className="nav-actions">
            <button
              onClick={() => setIsOpen(!isOpen)}
              className="nav-toggle"
              aria-label="Menú"
            >
              {isOpen ? <X className="nav-icon" /> : <Menu className="nav-icon" />}
            </button>
            
            <div className="nav-links">
              {navItems.map((item) => {
                const isActive = location.pathname === item.path || location.pathname.startsWith(item.path + '/');
                return (
                  <Link
                    key={item.path}
                    to={item.path}
                    className={`nav-link ${isActive ? 'nav-link-active' : 'nav-link-inactive'}`}
                  >
                    {item.icon}
                    <span className="nav-link-label">{item.label}</span>
                  </Link>
                );
              })}
            </div>
          </div>
        </div>
      </div>
      
      {isOpen && (
        <div className="mobile-menu-overlay">
          <div className="mobile-menu-panel">
            <button onClick={() => setIsOpen(false)} className="mobile-menu-close">
              <X className="nav-icon" />
            </button>
            {navItems.map((item) => {
              const isActive = location.pathname === item.path || location.pathname.startsWith(item.path + '/');
              return (
                <Link
                  key={item.path}
                  to={item.path}
                  onClick={() => setIsOpen(false)}
                  className={`mobile-menu-link ${isActive ? 'mobile-menu-link-active' : 'mobile-menu-link-inactive'}`}
                >
                  {item.icon}
                  <span className="mobile-menu-link-label">{item.label}</span>
                </Link>
              );
            })}
          </div>
        </div>
      )}
    </nav>
  );
}
