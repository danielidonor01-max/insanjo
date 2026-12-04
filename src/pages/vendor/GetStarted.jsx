import { Store } from 'lucide-react';
import SEO from '../../components/SEO';
import { AuthHeading, AuthLayout, StatusIcon, TextLink } from '../../components/auth/ui';

/**
 * Placeholder for the vendor branch of "Choose your account type".
 * Vendor auth will reuse the customer primitives in the next phase.
 */
export default function VendorGetStarted() {
  return (
    <AuthLayout
      back={{ to: '/get-started', label: 'Account type' }}
      aside={{
        image: '/1.png',
        headline: 'Run your shop from one place.',
        body: 'Sales, stock and your team — and customers who can find you.',
      }}
    >
      <SEO title="Vendors | Insanjo" description="Vendor sign-in on the web." url="https://insanjo.com/vendor/get-started" />
      <AuthHeading
        icon={<StatusIcon icon={Store} />}
        title="Vendor accounts"
        subtitle="The new vendor sign-in is on its way. Until then, use the current vendor login."
      />
      <TextLink
        to="/login"
        className="mt-8 flex h-12 items-center justify-center rounded-auth-control bg-auth-action text-[15px] font-semibold text-white hover:bg-auth-action-hover hover:text-white hover:no-underline sm:h-11"
      >
        Go to vendor login
      </TextLink>
    </AuthLayout>
  );
}
