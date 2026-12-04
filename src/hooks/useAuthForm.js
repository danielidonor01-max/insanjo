import { useCallback, useRef, useState } from 'react';

/**
 * Small form state helper for the auth screens.
 *
 * - `validate(values)` returns { [field]: "error" | "" }.
 * - Errors show for a field once it has been blurred (or after a submit
 *   attempt), and update live as the user corrects it.
 * - `handleSubmit(fn)` validates everything, focuses the first invalid
 *   field, and blocks double submits while `fn` is running.
 */
export function useAuthForm(initialValues, validate) {
  const [values, setValues] = useState(initialValues);
  const [touched, setTouched] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const busyRef = useRef(false);
  const inputs = useRef({});

  const errors = validate(values);
  const visibleError = (name) => (touched[name] ? errors[name] || '' : '');

  const setValue = useCallback((name, value) => {
    setValues((prev) => ({ ...prev, [name]: value }));
  }, []);

  const field = (name) => ({
    name,
    value: values[name],
    error: visibleError(name),
    ref: (el) => {
      if (el) inputs.current[name] = el;
    },
    onChange: (event) => {
      const { type, checked, value } = event.target;
      setValue(name, type === 'checkbox' ? checked : value);
    },
    onBlur: () => setTouched((prev) => (prev[name] ? prev : { ...prev, [name]: true })),
  });

  const handleSubmit = (onValid) => async (event) => {
    event?.preventDefault();
    if (busyRef.current) return;

    const allTouched = Object.fromEntries(Object.keys(values).map((key) => [key, true]));
    setTouched(allTouched);

    const firstInvalid = Object.keys(values).find((key) => errors[key]);
    if (firstInvalid) {
      inputs.current[firstInvalid]?.focus();
      return;
    }

    busyRef.current = true;
    setSubmitting(true);
    try {
      await onValid(values);
    } finally {
      busyRef.current = false;
      setSubmitting(false);
    }
  };

  return { values, setValue, field, handleSubmit, submitting, errors };
}
