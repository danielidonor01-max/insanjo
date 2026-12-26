
import { useEffect, useState, useCallback } from "react";
import { Link } from "react-router-dom";
import {
  Menu,
  X,
  Moon,
  Sun,
  ArrowUpRight,
  LogOut,
  LayoutDashboard,
} from "lucide-react";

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

  const accountLink = !isAuthenticated
    ? { to: "/download", label: "Get the app" }
    : role === "customer"
      ? { to: "/customer/home", label: "My dashboard" }
      : { to: "/vendor/dashboard", label: "My store" };

  const primaryCta = !isAuthenticated
    ? { to: "/get-started", label: "Get started" }
    : null;

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 16);

    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });

    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    if (!open) return;

    const onKeyDown = (e) => {
      if (e.key === "Escape") setOpen(false);
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open]);

  const handleNavClick = useCallback(
    (e, href) => {
      e.preventDefault();
      setOpen(false);
      scrollToSection(href);
    },
    [scrollToSection]
  );

  const closeMenu = () => setOpen(false);

  const handleLogout = () => {
    closeMenu();
    logout();
  };

  const themeButton = (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label={`Switch to ${isDark ? "light" : "dark"} mode`}
      className="group grid h-10 w-10 shrink-0 place-items-center rounded-full border border-line/80 bg-surface/70 text-muted transition-all duration-300 hover:border-accent/30 hover:bg-accent-soft hover:text-ink"
    >
      {isDark ? (
        <Sun size={17} className="transition-transform duration-300 group-hover:rotate-45" />
      ) : (
        <Moon size={17} className="transition-transform duration-300 group-hover:-rotate-12" />
      )}
    </button>
  );

  const navLinks = (mobile = false) =>
    NAV_LINKS.map((link) => (
      <a
        key={link.href}
        href={link.href}
        onClick={(e) => handleNavClick(e, link.href)}
        className={
          mobile
            ? "rounded-xl px-4 py-3 text-[15px] font-medium text-muted transition-all hover:bg-accent-soft hover:text-ink"
            : "relative py-2 text-[13px] font-medium text-muted transition-colors duration-200 hover:text-ink after:absolute after:inset-x-0 after:-bottom-1 after:h-px after:origin-left after:scale-x-0 after:bg-accent after:transition-transform hover:after:scale-x-100"
        }
      >
        {link.label}
      </a>
    ));

  return (
    <header className="fixed inset-x-0 top-0 z-50 px-3 pt-3 sm:px-5">
      <nav
        className={`relative mx-auto flex h-[66px] max-w-7xl items-center justify-between rounded-2xl px-4 sm:px-6 transition-all duration-300 ${
          scrolled
            ? "border border-line/80 bg-canvas/85 shadow-lg shadow-black/[0.04] backdrop-blur-2xl"
            : "border border-transparent bg-canvas/30 backdrop-blur-md"
        }`}
      >
        {/* Brand */}
        <div className="flex shrink-0 items-center">
          <Logo height={27} />
        </div>

        {/* Desktop navigation */}
        <div className="absolute left-1/2 hidden -translate-x-1/2 items-center gap-8 lg:flex">
          {navLinks()}
        </div>

        {/* Desktop actions */}
        <div className="hidden shrink-0 items-center gap-2 md:flex">
          {themeButton}

          {!isAuthenticated ? (
            <>
              <Link
                to={accountLink.to}
                className="rounded-full px-4 py-2.5 text-[13px] font-semibold text-muted transition-colors hover:text-ink"
              >
                {accountLink.label}
              </Link>

              <Link
                to={primaryCta.to}
                className="group inline-flex items-center gap-2 rounded-full bg-ink px-5 py-3 text-[13px] font-semibold text-canvas transition-all duration-300 hover:bg-accent hover:shadow-lg hover:shadow-accent/15"
              >
                {primaryCta.label}
                <ArrowUpRight
                  size={15}
                  className="transition-transform duration-200 group-hover:-translate-y-0.5 group-hover:translate-x-0.5"
                />
              </Link>
            </>
          ) : (
            <>
              <Link
                to={accountLink.to}
                className="inline-flex items-center gap-2 rounded-full px-4 py-2.5 text-[13px] font-semibold text-ink transition-colors hover:bg-accent-soft"
              >
                <LayoutDashboard size={15} />
                {accountLink.label}
              </Link>

              <button
                type="button"
                onClick={logout}
                aria-label="Log out"
                className="grid h-10 w-10 place-items-center rounded-full text-muted transition-colors hover:bg-red-500/10 hover:text-red-500"
              >
                <LogOut size={16} />
              </button>
            </>
          )}
        </div>

        {/* Mobile actions */}
        <div className="flex items-center gap-2 md:hidden">
          {themeButton}

          <button
            type="button"
            onClick={() => setOpen((v) => !v)}
            aria-label={open ? "Close menu" : "Open menu"}
            aria-expanded={open}
            aria-controls="mobile-navigation"
            className="grid h-10 w-10 place-items-center rounded-full border border-line/80 bg-surface/70 text-ink transition-all hover:bg-accent-soft"
          >
            {open ? <X size={19} /> : <Menu size={19} />}
          </button>
        </div>
      </nav>

      {/* Mobile navigation */}
      <div
        id="mobile-navigation"
        aria-hidden={!open}
        className={`mx-auto mt-2 max-w-7xl overflow-hidden rounded-2xl border border-line/80 bg-canvas/95 shadow-xl shadow-black/[0.06] backdrop-blur-2xl transition-all duration-300 md:hidden ${
          open
            ? "visible translate-y-0 opacity-100"
            : "invisible -translate-y-2 opacity-0 pointer-events-none"
        }`}
      >
        <div className="flex flex-col gap-1 p-3">
          {navLinks(true)}

          <div className="my-2 h-px bg-line" />

          {!isAuthenticated ? (
            <>
              <Link
                to={accountLink.to}
                onClick={closeMenu}
                className="rounded-xl px-4 py-3 text-sm font-semibold text-ink transition-colors hover:bg-accent-soft"
              >
                {accountLink.label}
              </Link>

              <Link
                to={primaryCta.to}
                onClick={closeMenu}
                className="flex items-center justify-center gap-2 rounded-xl bg-ink px-5 py-3.5 text-sm font-semibold text-canvas transition-colors hover:bg-accent"
              >
                Get started
                <ArrowUpRight size={16} />
              </Link>
            </>
          ) : (
            <>
              <Link
                to={accountLink.to}
                onClick={closeMenu}
                className="flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-semibold text-ink transition-colors hover:bg-accent-soft"
              >
                <LayoutDashboard size={17} />
                {accountLink.label}
              </Link>

              <button
                type="button"
                onClick={handleLogout}
                className="flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-medium text-red-500 transition-colors hover:bg-red-500/10"
              >
                <LogOut size={17} />
                Log out
              </button>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
