
import { useEffect, useState, useCallback } from "react";
import { Link } from "react-router-dom";
import { Menu, X, Moon, Sun } from "lucide-react";
import Logo from "./Logo";
import { useTheme } from "../hooks/useTheme";
import { useSectionNav } from "../hooks/useSectionNav";
import { useAuth } from "../hooks/useAuth";
import { NAV_LINKS } from "../constants/navigation";

export default function Navbar() {
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);
  const { isDark, toggleTheme } = useTheme();
  const { scrollToSection } = useSectionNav();
  const { isAuthenticated, role, logout } = useAuth();

  // Logged out: "Get the app" (secondary) and "Get started" (primary). Get
  // started asks customer or vendor, then offers log in or sign up for that
  // account type, so one button serves both audiences.
  // Logged in: My account (customers) or Invite vendors (vendors), plus Log out.
  // (These replace "Sign up", which only led to vendor sign-up, and "Be The
  // First", a pre-launch waitlist CTA; the waitlist section stays on the page.)
  const accountLink = !isAuthenticated
    ? { to: "/download", label: "Get the app" }
    : role === "customer"
      ? { to: "/customer/home", label: "My account" }
      : { to: "/invite", label: "Invite vendors" };
  const primaryCta = isAuthenticated ? null : { to: "/get-started", label: "Get started" };

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const handleNavClick = useCallback((e, href) => {
    e.preventDefault();
    setOpen(false);
    scrollToSection(href);
  }, [scrollToSection]);

  return (
    <header
      className={`fixed inset-x-0 top-0 z-50 transition-all duration-300 ${scrolled
        ? 'border-b border-line bg-canvas/80 backdrop-blur-xl'
        : 'border-b border-transparent bg-transparent'
        }`}
    >
      <nav className="relative mx-auto flex h-16 max-w-7xl items-center justify-between px-5 sm:px-8">
        <Logo height={26} />

        {/* Centered links */}
        <div className="absolute left-1/2 hidden -translate-x-1/2 items-center gap-9 md:flex">
          {NAV_LINKS.map((l) => (
            <a
              key={l.href}
              href={l.href}
              onClick={(e) => handleNavClick(e, l.href)}
              className="text-sm font-medium text-muted transition-colors hover:text-ink"
            >
              {l.label}
            </a>
          ))}
        </div>

        {/* Right CTA */}
        <div className="hidden items-center gap-3 md:flex">
          <button
            type="button"
            onClick={toggleTheme}
            aria-label="Toggle theme"
            className="grid h-11 w-11 place-items-center rounded-full border border-line bg-surface text-ink transition-all duration-300 hover:bg-accent-soft hover:rotate-12"
          >
            {isDark ? <Sun size={18} /> : <Moon size={18} />}
          </button>

          {isAuthenticated && (
            <button
              type="button"
              onClick={logout}
              className="hidden rounded-full px-3 py-2.5 text-sm font-medium text-muted transition-colors hover:text-ink lg:inline-flex"
            >
              Log out
            </button>
          )}

          <Link
            to={accountLink.to}
            className="rounded-full px-4 py-2.5 text-sm font-semibold text-ink transition-colors hover:text-accent"
          >
            {accountLink.label}
          </Link>

          {primaryCta && (
            <Link
              to={primaryCta.to}
              className="rounded-full bg-ink px-5 py-2.5 text-sm font-semibold text-canvas transition-colors duration-300 hover:bg-accent"
            >
              {primaryCta.label}
            </Link>
          )}
        </div>

        <div className="flex items-center gap-2 md:hidden">
           <button
              type="button"
              onClick={toggleTheme}
              aria-label="Toggle theme"
              className="grid h-11 w-11 place-items-center rounded-full border border-line bg-surface text-ink transition-all duration-300 hover:bg-accent-soft hover:rotate-12"
            >
              {isDark ? <Sun size={18} /> : <Moon size={18} />}
            </button>
            
          <button
            type="button"
            className="grid h-10 w-10 place-items-center rounded-lg text-ink md:hidden"
            aria-label={open ? 'Close menu' : 'Open menu'}
            aria-expanded={open}
            onClick={() => setOpen((v) => !v)}
          >
            {open ? <X size={22} /> : <Menu size={22} />}
          </button>
         
        </div>
      </nav>

      {/* Mobile menu */}
      <div
        className={`overflow-hidden border-line bg-canvas/95 backdrop-blur-xl md:hidden ${open ? 'max-h-96 border-t' : 'max-h-0'
          } transition-[max-height] duration-300 ease-out`}
      >
        <div className="flex flex-col gap-1 px-5 py-4">
          {NAV_LINKS.map((l) => (
            <a
              key={l.href}
              href={l.href}
              onClick={(e) => handleNavClick(e, l.href)}
              className="rounded-lg px-2 py-3 text-base font-medium text-muted transition-colors hover:bg-accent-soft hover:text-ink"
            >
              {l.label}
            </a>
          ))}
          <div className="mt-2 flex gap-2">
            <Link
              to={accountLink.to}
              onClick={() => setOpen(false)}
              className="inline-flex flex-1 items-center justify-center rounded-full border border-line px-5 py-3 text-sm font-semibold text-ink"
            >
              {accountLink.label}
            </Link>
            {isAuthenticated && (
              <button
                type="button"
                onClick={() => {
                  setOpen(false);
                  logout();
                }}
                className="inline-flex flex-1 items-center justify-center rounded-full border border-line px-5 py-3 text-sm font-semibold text-muted"
              >
                Log out
              </button>
            )}
          </div>
          {primaryCta && (
            <Link
              to={primaryCta.to}
              onClick={() => setOpen(false)}
              className="mt-2 inline-flex items-center justify-center rounded-full bg-ink px-5 py-3 text-sm font-semibold text-canvas"
            >
              {primaryCta.label}
            </Link>
          )}
        </div>
      </div>
    </header>
  );
}
