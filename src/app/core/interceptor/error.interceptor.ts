import { HttpErrorResponse, HttpEvent, HttpHandlerFn, HttpRequest } from '@angular/common/http';
import { inject } from '@angular/core';
import { Observable, throwError } from 'rxjs';
import { catchError } from 'rxjs/operators';
import { Router } from '@angular/router';

export function errorInterceptor(
  request: HttpRequest<unknown>,
  next: HttpHandlerFn,
): Observable<HttpEvent<unknown>> {
  const router = inject(Router);

  return next(request).pipe(
    catchError((error: HttpErrorResponse) => {
      if (error.status === 0) {
        return throwError(() => new Error('Không thể kết nối tới máy chủ. Vui lòng kiểm tra mạng.'));
      }

      if ([401, 403].includes(error.status)) {
        localStorage.removeItem('user');
        void router.navigate(['/']);

        const defaultMessage =
          error.status === 401
            ? 'Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.'
            : 'Bạn không có quyền truy cập chức năng này.';

        return throwError(() => new Error(defaultMessage));
      }

      if (error.status === 400 && error.error?.errors) {
        const errorMessages = Object.values(error.error.errors)
          .flat()
          .filter((message) => typeof message === 'string');

        if (errorMessages.length > 0) {
          return throwError(() => ({
            message: errorMessages[0],
            validationErrors: error.error.errors,
          }));
        }
      }

      const errorMessage = error.error?.message || 'Đã xảy ra lỗi. Vui lòng thử lại sau.';
      return throwError(() => new Error(errorMessage));
    }),
  );
}