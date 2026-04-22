import { HttpInterceptorFn } from '@angular/common/http';

/** Backend expects `Authorization: User <jwt>` or `Admin <jwt>` (see token.utils / authentication middleware). */
export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const token = localStorage.getItem('accessToken');
  if (!token) {
    return next(req);
  }

  let prefix = 'User';
  const raw = localStorage.getItem('user');
  if (raw) {
    try {
      const user = JSON.parse(raw) as { role?: string };
      if (user.role && user.role !== 'USER') {
        prefix = 'Admin';
      }
    } catch {
      /* ignore */
    }
  }

  return next(
    req.clone({
      setHeaders: { Authorization: `${prefix} ${token}` },
    })
  );
};
