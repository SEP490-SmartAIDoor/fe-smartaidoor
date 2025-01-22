import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Router } from '@angular/router';
import { BehaviorSubject, Observable, throwError } from 'rxjs';
import { catchError, map } from 'rxjs/operators';
import { environment } from 'src/environments/environment';
import { jwtDecode } from 'jwt-decode';
import { LoginResponse } from 'src/app/modules/uikit/pages/table/model/responses/login-response';
import { Users } from 'src/app/modules/uikit/pages/table/model/users.model';

@Injectable({
  providedIn: 'root',
})
export class AuthenticationService {
  private userSubject: BehaviorSubject<Users | null>;
  public user: Observable<Users | null>;
  private refreshTokenTimeout: any;

  constructor(private http: HttpClient, private router: Router) {
    this.userSubject = new BehaviorSubject<Users | null>(this.getUserFromStorage());
    this.user = this.userSubject.asObservable();
  }

  public get currentUserValue(): Users | null {
    return this.userSubject.value;
  }

  public get isAuthenticated(): boolean {
    const user = this.currentUserValue;
    if (!user) return false;

    // Check if token is expired
    const decodedToken: any = jwtDecode(user.token);
    const tokenExp = decodedToken.exp * 1000;
    return Date.now() < tokenExp;
  }

  login(email: string, password: string): Observable<LoginResponse> {
    return this.http
      .post<LoginResponse>(`${environment.BACKEND_API_URL}/api/auth/login`, {
        email,
        password,
      })
      .pipe(
        map((response) => {
          if (response.isSucceed) {
            const decodedToken = jwtDecode(response.token);
            console.log('Decoded token:', decodedToken);

            const user: Users = {
              email: response.email,
              userId: response.userId,
              token: response.token,
              refreshToken: response.refreshToken,
              role: response.role,
              isActived: true,
              expiration: response.expiration,
            };

            console.log('Created user object:', user);

            this.storeUserData(user);
            this.startRefreshTokenTimer();
          }
          return response;
        }),
        catchError((error) => {
          console.error('Login error:', error);
          return throwError(() => new Error(error.error?.message || 'Login failed'));
        }),
      );
  }

  refreshToken(): Observable<LoginResponse> {
    const user = this.currentUserValue;
    if (!user) {
      return throwError(() => new Error('No user session found'));
    }

    return this.http
      .post<LoginResponse>(`${environment.BACKEND_API_URL}/api/auth/token`, {
        accessToken: user.token,
        refreshToken: user.refreshToken,
      })
      .pipe(
        map((response) => {
          if (response.isSucceed) {
            const updatedUser: Users = {
              ...user,
              token: response.token,
              refreshToken: response.refreshToken,
              expiration: response.expiration,
            };
            this.storeUserData(updatedUser);
            this.startRefreshTokenTimer();
            return response;
          }
          throw new Error(response.message || 'Token refresh failed');
        }),
        catchError((error) => {
          this.logOut();
          return throwError(() => error);
        }),
      );
  }

  private getUserFromStorage(): Users | null {
    const storedUser = localStorage.getItem('user');
    if (!storedUser) return null;

    try {
      const user: Users = JSON.parse(storedUser);
      if (!user.token) return null;

      // Check token expiration
      const decodedToken: any = jwtDecode(user.token);
      const tokenExp = decodedToken.exp * 1000;
      if (Date.now() >= tokenExp) {
        this.logOut();
        return null;
      }

      return user;
    } catch {
      localStorage.removeItem('user');
      return null;
    }
  }

  private getClaimFromToken(token: string, claimKey: string): string {
    try {
      const decodedToken: any = jwtDecode(token);
      switch (claimKey) {
        case 'role':
          return decodedToken.r || '';
        case 'userId':
          return decodedToken.uid || '';
        default:
          return decodedToken[claimKey] || '';
      }
    } catch {
      return '';
    }
  }

  private storeUserData(user: Users): void {
    localStorage.setItem('user', JSON.stringify(user));
    this.userSubject.next(user);
  }

  private startRefreshTokenTimer(): void {
    const user = this.currentUserValue;
    if (!user) return;

    const jwtToken: any = jwtDecode(user.token);
    const expires = new Date(jwtToken.exp * 1000);
    const timeout = expires.getTime() - Date.now() - 60 * 1000; // Refresh 1 minute before expiry

    this.stopRefreshTokenTimer();
    this.refreshTokenTimeout = setTimeout(() => {
      this.refreshToken().subscribe();
    }, Math.max(0, timeout));
  }

  private stopRefreshTokenTimer(): void {
    if (this.refreshTokenTimeout) {
      clearTimeout(this.refreshTokenTimeout);
    }
  }

  logOut(): void {
    this.stopRefreshTokenTimer();
    localStorage.removeItem('user');
    this.userSubject.next(null);
    this.router.navigate(['/auth/sign-in']);
  }

  public getEmailFromToken(): string | null {
    const user = this.currentUserValue;
    if (!user?.token) return null;
    return this.getClaimFromToken(user.token, 'email');
  }

  public getRoleFromToken(): string | null {
    const user = this.currentUserValue;
    if (!user?.token) return null;
    try {
      const decodedToken: any = jwtDecode(user.token);
      const role = (decodedToken.r || decodedToken.role || '').toUpperCase();
      return role;
    } catch (error) {
      console.error('Error decoding token:', error);
      return null;
    }
  }
}
