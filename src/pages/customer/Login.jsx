import { useState } from 'react';
import { useLocation, useSearchParams } from 'react-router-dom';
import SEO from '../../components/SEO';
import {
  AuthFooter,
  AuthHeading,
  AuthLayout,
  Divider,
  FormAlert,
  GoogleButton,
  PasswordField,
  PrimaryButton,
  TextField,
  TextLink,
} from '../../components/auth/ui';
import { useAuthForm } from '../../hooks/useAuthForm';
import { useAuth } from '../../hooks/useAuth';
import { useGoogleSignIn } from '../../hooks/useGoogleSignIn';
import * as customerAuth from '../../services/customerAuth';
import { validateEmail, validatePassword } from '../../utils/authValidation';
import { withNext } from '../../utils/authRedirect';

/**
 * Customer login. On success the session is started and <GuestRoute>
 * forwards the user to ?next= (or the customer home).
 */
export default function CustomerLogin() {
  const { startSession } = useAuth();
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const [serverError, setServerError] = useState('');
  const notice = location.state?.notice || '';
  const google = useGoogleSignIn({ onError: setServerError });

  const form = useAuthForm({ email: location.state?.email || '', password: '' }, (v) => ({
    email: validateEmail(v.email),
    password: validatePassword(v.password),
  }));

  const onSubmit = form.handleSubmit(async ({ email, password }) => {
    setServerError('');
    try {
      const session = await customerAuth.login(email, password);
      await startSession({ user: session.user, role: 'customer' });
    } catch (err) {
      setServerError(err.userMessage || 'We couldn’t log you in. Please try again.');
    }
  });

  const busy = form.submitting || google.busy;

  return (
    <AuthLayout>
      <SEO title="Log in | Insanjo" description="Log in to your Insanjo customer account." url="https://insanjo.com/customer/login" />

      <AuthHeading title="Log in as a customer" subtitle="Welcome back. Enter your details to continue." />

      {notice && <FormAlert tone="success" className="mt-6">{notice}</FormAlert>}

      <form noValidate onSubmit={onSubmit} className="mt-8" aria-label="Log in">
        <div className="space-y-4">
          <TextField
            {...form.field('email')}
            label="Email"
            required
            type="email"
            inputMode="email"
            autoComplete="email"
            autoCapitalize="none"
            autoCorrect="off"
            spellCheck={false}
            placeholder="you@example.com"
            disabled={busy}
          />
          <PasswordField
            {...form.field('password')}
            label="Password"
            labelAside={
              <TextLink
                to={withNext('/customer/forgot-password', searchParams)}
                state={{ email: form.values.email }}
                className="text-[13.5px]"
              >
                Forgot password?
              </TextLink>
            }
            required
            autoComplete="current-password"
            placeholder="Enter your password"
            disabled={busy}
          />
        </div>

        <FormAlert className="mt-5">{serverError}</FormAlert>

        <PrimaryButton className="mt-6" loading={form.submitting} disabled={google.busy} loadingLabel="Logging in">
          Log in
        </PrimaryButton>
      </form>

      <Divider className="my-6" />

      <GoogleButton onCredential={google.handleCredential} onError={setServerError} busy={google.busy} disabled={form.submitting} />

      <AuthFooter className="mt-8">
        Don’t have an account? <TextLink to={withNext('/customer/signup', searchParams)}>Sign up</TextLink>
      </AuthFooter>
    </AuthLayout>
  );
}
