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

      <div className="relative mb-7 aspect-4/3 overflow-hidden rounded-auth-card border bg-line lg:hidden">
        <img src="/1.png" alt="" className="h-full w-full object-cover object-top" />
        <div className="absolute inset-0 bg-[linear-gradient(to_top,rgba(4,22,56,0.55),transparent_55%)]" />
      </div>

      <AuthHeading

        title="Vendor accounts"
        subtitle="Choose below; to continue"
      />
      <TextLink
        to="/login"
        className="mt-8 flex h-12 items-center justify-center rounded-auth-control bg-auth-action text-[15px] font-semibold text-white hover:bg-auth-action-hover hover:text-white hover:no-underline sm:h-11"
      >
        Go to vendor login
      </TextLink>

      <TextLink
        to="/signup"
        className="mt-2 flex h-12 items-center justify-center rounded-auth-control bg-blue text-[15px] font-semibold text-white hover:bg-auth-action-h hover:text-white hover:no-underline sm:h-11"
      >
        Go to vendor Signup
      </TextLink>

    </AuthLayout>
  );
}
