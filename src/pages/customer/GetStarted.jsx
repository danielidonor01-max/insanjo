import { useNavigate, useSearchParams } from 'react-router-dom';
import SEO from '../../components/SEO';
import { AuthHeading, AuthLayout, PrimaryButton } from '../../components/auth/ui';
import { withNext } from '../../utils/authRedirect';

export default function CustomerGetStarted() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  return (
    <AuthLayout back={{ to: withNext('/get-started', searchParams), label: 'Account type' }}>
      <SEO
        title="Get started | Insanjo"
        description="Register or log in to Insanjo as a customer."
        url="https://insanjo.com/customer"
      />

      {/* Below desktop the photo panel is hidden, so show it inline */}
      <div className="relative mb-7 aspect-[4/3] overflow-hidden rounded-auth-card border border-auth-line lg:hidden">
        <img src="/2.png" alt="" className="h-full w-full object-cover object-top" />
        <div className="absolute inset-0 bg-[linear-gradient(to_top,rgba(4,22,56,0.55),transparent_55%)]" />
      </div>

      <AuthHeading title="Let’s get started" subtitle="Register or log in as a customer." />

      <div className="mt-8 grid gap-3">
        <PrimaryButton type="button" onClick={() => navigate(withNext('/customer/login', searchParams))}>
          Log in
        </PrimaryButton>
        <PrimaryButton type="button" variant="secondary" onClick={() => navigate(withNext('/customer/signup', searchParams))}>
          Create an account
        </PrimaryButton>
      </div>
    </AuthLayout>
  );
}
