import { useEffect, useRef, useState } from 'react';
import { ENV } from '../../../config/env';
import { cn } from '../../../utils/cn';
import Spinner from './Spinner';

const GSI_SRC = 'https://accounts.google.com/gsi/client';
let gsiPromise = null;

/** Loads Google Identity Services once per page. */
function loadGsi() {
  if (window.google?.accounts?.id) return Promise.resolve(window.google);
  if (!gsiPromise) {
    gsiPromise = new Promise((resolve, reject) => {
      const script = document.createElement('script');
      script.src = GSI_SRC;
      script.async = true;
      script.defer = true;
      script.onload = () => resolve(window.google);
      script.onerror = () => {
        gsiPromise = null;
        reject(new Error('Could not load Google sign-in.'));
      };
      document.head.appendChild(script);
    });
  }
  return gsiPromise;
}

/** Google's multicolour "G" (brand asset, per Google's sign-in branding guidelines). */
export function GoogleG({ size = 20 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" aria-hidden="true">
      <path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z" />
      <path fill="#FF3D00" d="m6.3 14.7 6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z" />
      <path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z" />
      <path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z" />
    </svg>
  );
}

/**
 * "Continue with Google", styled like the mobile app.
 *
 * With VITE_GOOGLE_CLIENT_ID set, Google's own GIS button is rendered
 * transparently over this one, so the click is handled by Google and
 * `onCredential(idToken)` receives a real ID token. Without it, clicking
 * reports a friendly "not available" error through `onError`.
 */
export default function GoogleButton({
  onCredential,
  onError,
  busy = false,
  disabled = false,
  label = 'Continue with Google',
  context = 'signin',
  className,
}) {
  const clientId = ENV.GOOGLE_CLIENT_ID;
  const wrapRef = useRef(null);
  const gsiRef = useRef(null);
  const [ready, setReady] = useState(false);
  const handlers = useRef({ onCredential, onError });
  handlers.current = { onCredential, onError };

  useEffect(() => {
    if (!clientId) return undefined;
    let cancelled = false;

    loadGsi()
      .then((google) => {
        if (cancelled || !gsiRef.current || !wrapRef.current) return;

        google.accounts.id.initialize({
          client_id: clientId,
          context,
          ux_mode: 'popup',
          callback: (response) => {
            if (response?.credential) handlers.current.onCredential?.(response.credential);
            else handlers.current.onError?.('Google sign-in was cancelled.');
          },
        });

        // GIS caps its button at 400×40; scale it to cover ours exactly.
        const { width, height } = wrapRef.current.getBoundingClientRect();
        const gsiWidth = Math.max(200, Math.min(400, Math.round(width)));
        gsiRef.current.innerHTML = '';
        google.accounts.id.renderButton(gsiRef.current, {
          type: 'standard',
          theme: 'filled_black',
          size: 'large',
          shape: 'rectangular',
          text: context === 'signup' ? 'signup_with' : 'continue_with',
          logo_alignment: 'center',
          width: gsiWidth,
        });
        gsiRef.current.style.transform = `scale(${width / gsiWidth}, ${height / 40})`;
        setReady(true);
      })
      .catch((err) => {
        if (!cancelled) handlers.current.onError?.(err.message);
      });

    return () => {
      cancelled = true;
    };
  }, [clientId, context]);

  const handleFallbackClick = () => {
    if (!clientId) {
      onError?.('Google sign-in isn’t available on the web yet. Please use your email and password.');
      return;
    }
    // Only reachable if the Google overlay hasn't rendered yet.
    window.google?.accounts?.id?.prompt?.();
  };

  const isDisabled = disabled || busy;

  return (
    <div
      ref={wrapRef}
      className={cn(
        'group relative h-12 w-full rounded-auth-control sm:h-11',
        // Google's iframe button is invisible; show its keyboard focus on ours.
        'focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-auth-primary',
        className,
      )}
    >
      <button
        type="button"
        onClick={handleFallbackClick}
        disabled={isDisabled}
        aria-busy={busy || undefined}
        className={cn(
          'flex h-full w-full items-center justify-center gap-2.5 rounded-auth-control border border-auth-line-strong bg-auth-surface',
          'text-[15px] font-semibold text-auth-fg transition-colors duration-100',
          // Hover is driven by the wrapper: Google's invisible iframe sits on top of this button.
          'group-hover:border-auth-line-hover group-hover:bg-auth-surface-hover',
          'focus-visible:outline-2 focus-visible:outline-offset-2 disabled:cursor-not-allowed disabled:opacity-55',
          ready && 'pointer-events-none',
        )}
        tabIndex={ready ? -1 : undefined}
        aria-hidden={ready || undefined}
      >
        {busy ? <Spinner label="Signing in with Google" /> : <GoogleG size={18} />}
        <span>{label}</span>
      </button>

      {clientId && (
        <div
          className={cn(
            'absolute inset-0 overflow-hidden rounded-auth-control opacity-[0.001]',
            (isDisabled || !ready) && 'pointer-events-none',
          )}
        >
          <div ref={gsiRef} className="origin-top-left" />
        </div>
      )}
    </div>
  );
}
