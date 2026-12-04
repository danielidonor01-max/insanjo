import { useCallback, useState } from 'react';
import { useAuth } from './useAuth';
import * as customerAuth from '../services/customerAuth';

/**
 * Exchanges a Google ID token for an Insanjo customer session. Existing
 * users are logged in; the API creates new users, which then land on the
 * customer home like any other sign-in (GuestRoute does the redirect).
 */
export function useGoogleSignIn({ onError } = {}) {
  const { startSession } = useAuth();
  const [busy, setBusy] = useState(false);

  const handleCredential = useCallback(
    async (idToken) => {
      if (busy) return;
      setBusy(true);
      onError?.('');
      try {
        const session = await customerAuth.googleLogin(idToken);
        await startSession({ user: session.user, role: 'customer' });
      } catch (err) {
        onError?.(err.userMessage || 'Google sign-in failed. Please try again.');
        setBusy(false);
      }
    },
    [busy, onError, startSession],
  );

  return { busy, handleCredential };
}
