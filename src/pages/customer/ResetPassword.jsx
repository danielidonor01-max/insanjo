import { useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { CheckCircle2, Link2Off } from 'lucide-react';
import SEO from '../../components/SEO';
import {
  AuthFooter,
  AuthHeading,
  AuthLayout,
  FormAlert,
  PasswordField,
  PrimaryButton,
  StatusIcon,
  TextLink,
} from '../../components/auth/ui';
import { useAuthForm } from '../../hooks/useAuthForm';
import * as customerAuth from '../../services/customerAuth';
import { validateConfirmPassword, validateNewPassword } from '../../utils/authValidation';

/**
 * Sets a new password from the emailed link (?token=…) via
 * /customers/reset-password.
 */
export default function CustomerResetPassword() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const token = searchParams.get('token') || '';
  const [done, setDone] = useState(false);
  const [serverError, setServerError] = useState('');

  const form = useAuthForm({ password: '', confirmPassword: '' }, (v) => ({
    password: validateNewPassword(v.password),
    confirmPassword: validateConfirmPassword(v.confirmPassword, v.password),
  }));

  const onSubmit = form.handleSubmit(async ({ password }) => {
    setServerError('');
    try {
      await customerAuth.resetPassword(token, password);
      setDone(true);
    } catch (err) {
      setServerError(err.userMessage);
    }
  });

  const seo = (
    <SEO
      title="Reset password | Insanjo"
      description="Choose a new password for your Insanjo customer account."
      url="https://insanjo.com/customer/reset-password"
    />
  );

  if (!token) {
    return (
      <AuthLayout>
        {seo}
        <AuthHeading
          icon={<StatusIcon icon={Link2Off} />}
          title="This link isn’t valid"
          subtitle="The password reset link is missing or has expired. Request a new one and use the latest email we send."
        />
        <PrimaryButton type="button" className="mt-8" onClick={() => navigate('/customer/forgot-password')}>
          Request a new link
        </PrimaryButton>
        <AuthFooter className="mt-8">
          Remembered it? <TextLink to="/customer/login">Log in</TextLink>
        </AuthFooter>
      </AuthLayout>
    );
  }

  return (
    <AuthLayout>
      {seo}
      <div key={done ? 'done' : 'form'} className="animate-overlay-in">
        {!done ? (
          <>
            <AuthHeading title="Set a new password" subtitle="Choose a strong password you don’t use anywhere else." />
            <form noValidate onSubmit={onSubmit} className="mt-8" aria-label="Set a new password">
              {/* Lets password managers attach the new password to the right account. */}
              <input type="hidden" name="username" autoComplete="username" />
              <div className="space-y-4">
                <PasswordField
                  {...form.field('password')}
                  label="New password"
                  required
                  autoComplete="new-password"
                  placeholder="Create a new password"
                  showStrength
                  disabled={form.submitting}
                />
                <PasswordField
                  {...form.field('confirmPassword')}
                  label="Confirm new password"
                  required
                  autoComplete="new-password"
                  placeholder="Re-enter your new password"
                  disabled={form.submitting}
                />
              </div>

              <FormAlert className="mt-5">
                {serverError && (
                  <>
                    {serverError}{' '}
                    <TextLink to="/customer/forgot-password" className="whitespace-nowrap">
                      Request a new link
                    </TextLink>
                  </>
                )}
              </FormAlert>

              <PrimaryButton className="mt-6" loading={form.submitting} loadingLabel="Updating password">
                Update password
              </PrimaryButton>
            </form>
            <AuthFooter className="mt-8">
              Remembered it? <TextLink to="/customer/login">Log in</TextLink>
            </AuthFooter>
          </>
        ) : (
          <>
            <AuthHeading
              icon={<StatusIcon icon={CheckCircle2} tone="success" />}
              title="Password updated"
              subtitle="You can now log in with your new password."
            />
            <PrimaryButton
              type="button"
              className="mt-8"
              onClick={() =>
                navigate('/customer/login', {
                  replace: true,
                  state: { notice: 'Password updated. Log in with your new password.' },
                })
              }
            >
              Continue to log in
            </PrimaryButton>
          </>
        )}
      </div>
    </AuthLayout>
  );
}
