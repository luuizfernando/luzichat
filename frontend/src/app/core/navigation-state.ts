import type { Router } from '@angular/router';

export function navigationEmail(router: Router): string | null {
  const state: unknown = router.currentNavigation()?.extras.state ?? history.state;
  if (typeof state === 'object' && state !== null && 'email' in state) {
    const email = state.email;
    return typeof email === 'string' && email.length > 0 ? email : null;
  }
  return null;
}
