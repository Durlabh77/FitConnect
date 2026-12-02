import { useState, type ReactNode } from 'react';
import { Link, NavLink, useNavigation } from 'react-router';
import { ArrowUpRight, Menu, Activity, ArrowRight } from 'lucide-react';
import { Drawer } from '../ui/drawer';
import { Button } from '../ui/button';

const links = [
  { to: '/gyms', label: 'Explore gyms' },
  { to: '/trainers', label: 'Find trainers' },
  { to: '/dietitians', label: 'Dietitians' },
  { to: '/resources', label: 'Fitness resources' },
  { to: '/for-gym-owners', label: 'For gym owners' },
];
export function Brand() {
  return (
    <Link className="wordmark" to="/" aria-label="FitConnect home">
      <span className="brand-icon">
        <Activity size={20} aria-hidden="true" />
      </span>
      fit<span>connect</span>
      <span className="brand-dot">.</span>
    </Link>
  );
}
export function SiteLayout({
  children,
  diagnosticsEnabled = false,
}: {
  children: ReactNode;
  diagnosticsEnabled?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const navigation = useNavigation();
  return (
    <div className="site-shell">
      <header className="market-header">
        <div className="header-inner">
          <Brand />
          <nav className="desktop-nav" aria-label="Primary navigation">
            {links.map((link) => (
              <NavLink key={link.to} to={link.to}>
                {link.label}
              </NavLink>
            ))}
          </nav>
          <div className="header-actions">
            <Link to="/login">Login</Link>
            <Button asChild>
              <Link to="/register">
                Get started <ArrowUpRight size={16} aria-hidden="true" />
              </Link>
            </Button>
          </div>
          <button
            type="button"
            className="menu-toggle"
            aria-label="Open navigation"
            aria-expanded={open}
            aria-haspopup="dialog"
            onClick={() => setOpen(true)}
          >
            <Menu aria-hidden="true" />
          </button>
        </div>
      </header>
      <Drawer title="Navigation" open={open} onClose={() => setOpen(false)}>
        <nav className="mobile-nav" aria-label="Mobile navigation">
          {links.map((link) => (
            <NavLink key={link.to} to={link.to} onClick={() => setOpen(false)}>
              {link.label}
              <ArrowUpRight size={18} aria-hidden="true" />
            </NavLink>
          ))}
          <Link to="/login" onClick={() => setOpen(false)}>
            Login — coming soon
          </Link>
          <Link to="/register" onClick={() => setOpen(false)}>
            Get started — account preview
          </Link>
        </nav>
      </Drawer>
      {navigation.state !== 'idle' ? (
        <div className="route-progress" role="status">
          <span className="sr-only">Loading page…</span>
        </div>
      ) : null}
      {children}
      <footer className="market-footer">
        <div className="page-wrap footer-grid">
          <div>
            <Brand />
            <p>
              Your next chapter starts with
              <br />a place that fits you.
            </p>
            <span className="footer-note">Built for India. Built for your journey.</span>
          </div>
          <nav aria-label="Explore">
            <h2>Explore</h2>
            <Link to="/gyms">Explore gyms</Link>
            <Link to="/trainers">Trainers</Link>
            <Link to="/dietitians">Dietitians</Link>
            <Link to="/resources">Fitness resources</Link>
          </nav>
          <nav aria-label="FitConnect">
            <h2>FitConnect</h2>
            <Link to="/about">About</Link>
            <Link to="/for-gym-owners">For gym owners</Link>
            <Link to="/contact">Contact</Link>
            <Link to="/gyms?q=Bengaluru">
              Explore gyms <ArrowRight size={13} aria-hidden="true" />
            </Link>
          </nav>
          <div className="footer-mission">
            <span className="eyebrow">A LITTLE PROGRESS, EVERY DAY</span>
            <p>
              Find your space.
              <br />
              <strong>Make your move.</strong>
            </p>
          </div>
        </div>
        <div className="page-wrap footer-bottom">
          <span>© {new Date().getUTCFullYear()} FitConnect · Development preview</span>
          <nav aria-label="Legal">
            <Link to="/privacy">Privacy policy</Link>
            <Link to="/terms">Terms of service</Link>
            {diagnosticsEnabled ? <Link to="/dev/diagnostics">Development diagnostics</Link> : null}
          </nav>
        </div>
      </footer>
    </div>
  );
}
