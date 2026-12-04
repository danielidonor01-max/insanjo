import { useState } from 'react';
import { Eye, EyeOff } from 'lucide-react';
import TextField from './TextField';
import { PASSWORD_RULES } from '../../../utils/authValidation';
import { cn } from '../../../utils/cn';

const LEVELS = [
  { label: 'Too weak', bar: 'bg-auth-danger' },
  { label: 'Too weak', bar: 'bg-auth-danger' },
  { label: 'Weak', bar: 'bg-[#f5a524]' },
  { label: 'Fair', bar: 'bg-[#f5a524]' },
  { label: 'Good', bar: 'bg-auth-primary' },
  { label: 'Strong', bar: 'bg-auth-success' },
];

const HINTS = {
  length: '8+ characters',
  upper: 'an uppercase letter',
  lower: 'a lowercase letter',
  number: 'a number',
  special: 'a symbol',
};

const joinList = (items) =>
  items.length <= 1 ? items.join('') : `${items.slice(0, -1).join(', ')} and ${items[items.length - 1]}`;

/** Segmented strength meter + one line saying what's still missing. */
export function PasswordStrength({ password = '' }) {
  const missing = PASSWORD_RULES.filter((rule) => !rule.test(password));
  const score = PASSWORD_RULES.length - missing.length;
  const level = LEVELS[score];

  return (
    <div>
      <div className="flex gap-1" aria-hidden="true">
        {PASSWORD_RULES.map((rule, i) => (
          <span
            key={rule.key}
            className={cn('h-1 flex-1 rounded-full transition-colors duration-150', password && i < score ? level.bar : 'bg-auth-line')}
          />
        ))}
      </div>
      <p className="mt-2 text-[12.5px] leading-snug text-auth-muted" aria-live="polite">
        {!password
          ? 'Use 8+ characters with upper and lowercase letters, a number and a symbol.'
          : missing.length
            ? (
              <>
                <span className="font-medium text-auth-label">{level.label}.</span> Add {joinList(missing.map((m) => HINTS[m.key]))}.
              </>
            )
            : <span className="font-medium text-auth-success">Strong password.</span>}
      </p>
    </div>
  );
}

/** TextField with an eye toggle to show / hide the password. */
export default function PasswordField({ showStrength = false, ...props }) {
  const [visible, setVisible] = useState(false);
  const Icon = visible ? EyeOff : Eye;

  return (
    <TextField
      {...props}
      type={visible ? 'text' : 'password'}
      autoCapitalize="none"
      autoCorrect="off"
      spellCheck={false}
      hint={showStrength ? <PasswordStrength password={props.value} /> : props.hint}
      trailing={
        <button
          type="button"
          onClick={() => setVisible((v) => !v)}
          aria-label={visible ? 'Hide password' : 'Show password'}
          aria-pressed={visible}
          className="flex h-9 w-9 items-center justify-center rounded-md text-auth-muted transition-colors hover:text-auth-fg focus-visible:outline-2 focus-visible:outline-auth-primary"
        >
          <Icon size={17} strokeWidth={1.75} aria-hidden="true" />
        </button>
      }
    />
  );
}
