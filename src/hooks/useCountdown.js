import { useCallback, useEffect, useState } from 'react';

/** Seconds-remaining countdown, e.g. for "Resend code in 0:42". */
export function useCountdown(initialSeconds = 0) {
  const [remaining, setRemaining] = useState(initialSeconds);

  useEffect(() => {
    if (remaining <= 0) return undefined;
    const id = setTimeout(() => setRemaining((s) => s - 1), 1000);
    return () => clearTimeout(id);
  }, [remaining]);

  const restart = useCallback((seconds) => setRemaining(seconds), []);

  return [remaining, restart];
}

export const formatCountdown = (seconds) =>
  `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
