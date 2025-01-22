import { Injectable } from '@angular/core';
import { HttpErrorResponse, HttpEvent, HttpHandler, HttpInterceptor, HttpRequest } from '@angular/common/http';
import { Observable, throwError } from 'rxjs';
import { catchError } from 'rxjs/operators';

import { AuthenticationService } from '../services/authentication.service';
import { Router } from '@angular/router';

@Injectable()
export class ErrorInterceptor implements HttpInterceptor {
  constructor(private authService: AuthenticationService, private router: Router) {}

  intercept(request: HttpRequest<any>, next: HttpHandler): Observable<HttpEvent<any>> {
    return next.handle(request).pipe(
      catchError((error: HttpErrorResponse) => {
        if (error.status === 0) {
          return throwError(() => new Error('Unable to connect to the server. Please check your internet connection.'));
        }

        if ([401, 403].includes(error.status)) {
          // Auto logout if 401 or 403 response returned from api
          localStorage.removeItem('user');
          void this.router.navigate(['/auth/sign-in']);
        }

        const errorMessage = error.error?.message || error.statusText;
        return throwError(() => new Error(errorMessage));
      }),
    );
  }
}
