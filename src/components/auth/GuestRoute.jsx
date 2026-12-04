import { Navigate, Outlet, useSearchParams } from 'react-router-dom';
import { useAuthContext } from '../../context/AuthContext';
import { getSafeNext } from '../../utils/authRedirect';

export const HOME_PATH = {
  customer: '/customer/home',
  vendor: '/vendor/dashboard',
};

/**
 * Layout route for sign-in / sign-up screens: someone already signed in
 * as `role` is sent on to ?next= (or that role's home) instead.
 * This is also how a successful login leaves the auth screens.
 */
export default function GuestRoute({ role = 'customer' }) {
  const { status, isAuthenticated, role: sessionRole } = useAuthContext();
  const [searchParams] = useSearchParams();

  if (status === 'loading') {
    return <div className="min-h-dvh bg-auth-bg" aria-busy="true" />;
  }

  if (isAuthenticated && sessionRole === role) {
    return <Navigate to={getSafeNext(searchParams, HOME_PATH[role])} replace />;
  }

  return <Outlet />;
}
