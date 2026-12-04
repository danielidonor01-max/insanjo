import { useNavigate } from 'react-router-dom';
import { LogOut, MapPin, Search, Store } from 'lucide-react';
import SEO from '../../components/SEO';
import { Wordmark } from '../../components/auth/ui';
import { useAuth } from '../../hooks/useAuth';

function displayName(user) {
  const full = [user?.firstName, user?.lastName].filter(Boolean).join(' ').trim();
  return full || user?.fullName || user?.name || user?.username || user?.email || '';
}

function initials(name) {
  return (
    name
      .split(/[\s@._-]+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0].toUpperCase())
      .join('') || 'IN'
  );
}

/**
 * Placeholder customer home (protected). The real screen (location,
 * search, discover shops — mobile ref 06) comes in a later phase.
 */
export default function CustomerHome() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const name = displayName(user);
  const firstName = user?.firstName || name.split(' ')[0];

  const signOut = () => {
    logout();
    navigate('/customer/login', { replace: true, state: { notice: 'You’ve been signed out.' } });
  };

  return (
    <div className="min-h-dvh bg-auth-bg text-auth-fg antialiased">
      <SEO title="Home | Insanjo" description="Your Insanjo customer home." url="https://insanjo.com/customer/home" />

      <header className="border-b border-auth-line pt-[env(safe-area-inset-top)]">
        <div className="mx-auto flex h-16 max-w-[1120px] items-center gap-4 px-5 sm:px-8">
          <Wordmark />
          <div className="ml-auto flex items-center gap-3">
            <span
              aria-hidden="true"
              className="flex h-8 w-8 items-center justify-center rounded-full bg-[#1f6f4a] text-[12.5px] font-semibold text-[#d9fbe8]"
            >
              {initials(name)}
            </span>
            <span className="hidden max-w-[22ch] truncate text-[14px] font-medium text-auth-label sm:block">{name}</span>
            <button
              type="button"
              onClick={signOut}
              className="flex h-9 items-center gap-2 rounded-auth-control border border-auth-line-strong bg-auth-surface px-3 text-[13.5px] font-medium text-auth-fg transition-colors hover:bg-auth-surface-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-auth-primary"
            >
              <LogOut size={15} aria-hidden="true" />
              Sign out
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-[1120px] px-5 py-10 sm:px-8 sm:py-14">
        <p className="flex items-center gap-1.5 text-[13.5px] text-auth-muted">
          <MapPin size={14} aria-hidden="true" /> Location not set
        </p>
        <h1 className="mt-2 text-[28px] font-semibold leading-tight tracking-[-0.022em] sm:text-[34px]">
          {firstName ? `Welcome, ${firstName}.` : 'Welcome.'} What would you like to do?
        </h1>

        <div className="mt-6 flex h-12 max-w-[560px] items-center gap-3 rounded-auth-control border border-auth-line bg-auth-input px-4 text-[15px] text-auth-placeholder">
          <Search size={17} aria-hidden="true" />
          Search for an item
        </div>

        <section className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <div className="rounded-auth-card border border-auth-line bg-auth-panel p-5">
            <span className="flex h-10 w-10 items-center justify-center rounded-[9px] border border-auth-line-strong text-auth-label">
              <Store size={19} aria-hidden="true" />
            </span>
            <h2 className="mt-4 text-[16px] font-semibold">Discover shops around you</h2>
            <p className="mt-1 text-[14px] leading-snug text-auth-muted">Know which shop is closest to you.</p>
          </div>
        </section>

        <p className="mt-10 text-[13.5px] text-auth-muted">The full customer home is coming to the web soon.</p>
      </main>
    </div>
  );
}
