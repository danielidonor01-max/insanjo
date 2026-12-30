import { useEffect, useRef, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { ShoppingBag, Store } from 'lucide-react';
import SEO from '../../components/SEO';
import { AccountTypeCard, AuthFooter, AuthHeading, AuthLayout, TextLink } from '../../components/auth/ui';
import { withNext } from '../../utils/authRedirect';

const OPTIONS = [
  {
    id: 'customer',
    title: 'Customer',
    description: 'Find Products and Stores Around you! Get navigation help and contact vendors.',
    icon: ShoppingBag,
    to: '/customer',
  },
  {
    id: 'vendor',
    title: 'Vendor',
    description: 'Manage invoices, track expenses, and handle client payments',
    icon: Store,
    to: '/vendor/get-started',
  },
];

/** Long enough to register the selected state, short enough to feel instant. */
const SELECT_DELAY_MS = 140;

export default function AccountType() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [selected, setSelected] = useState('');
  const timer = useRef(null);

  useEffect(() => () => clearTimeout(timer.current), []);

  const choose = (option) => {
    if (selected) return;
    setSelected(option.id);
    timer.current = setTimeout(() => navigate(withNext(option.to, searchParams)), SELECT_DELAY_MS);
  };

  return (
    <AuthLayout back={{to:"/", label:"Back home"}} wide>
      <SEO
        title="Choose your account type | Insanjo"
        description="Sign in or create an Insanjo account as a customer or a vendor."
        url="https://insanjo.com/get-started"
      />

      <AuthHeading title="Choose your account type" subtitle="Select how you’ll be using Insanjo." />

      <div role="group" aria-label="Account type" className="mt-8 space-y-3">
        {OPTIONS.map((option) => (
          <AccountTypeCard
            key={option.id}
            icon={option.icon}
            title={option.title}
            description={option.description}
            selected={selected === option.id}
            disabled={Boolean(selected) && selected !== option.id}
            onSelect={() => choose(option)}
          />
        ))}
      </div>

      <AuthFooter className="mt-8">
        Already have an account? <TextLink to={withNext('/customer/login', searchParams)}>Log in</TextLink>
      </AuthFooter>
    </AuthLayout>
  );
}
