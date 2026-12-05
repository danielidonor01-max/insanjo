export function getSafeNext(searchParams, fallback = '/vendor/dashboard') {
  const next = searchParams.get('next') || '';

  return next.startsWith('/') && !next.startsWith('//')
    ? next
    : fallback;
}

/** Carry ?next= across the login <-> signup links. */
export function withNext(path, searchParams) {
  const next = searchParams.get('next');
  return next ? `${path}?next=${encodeURIComponent(next)}` : path;
}