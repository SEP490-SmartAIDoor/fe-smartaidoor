import { Injectable } from '@angular/core';
import { ActivatedRouteSnapshot, Router, RouterStateSnapshot } from '@angular/router';
import { Observable } from 'rxjs';
import { AuthenticationService } from '../services/authentication.service';

@Injectable({ providedIn: 'root' })
export class NonAuthGuard {
  constructor(private router: Router, private authService: AuthenticationService) {}

  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  canActivate(route: ActivatedRouteSnapshot, state: RouterStateSnapshot): boolean | Observable<boolean> {
    // If user is already authenticated, redirect to home
    if (this.authService.isAuthenticated) {
      // Get the user role to redirect to appropriate page
      const userRole = this.authService.getRoleFromToken();

      // Redirect based on role
      switch (userRole?.toUpperCase()) {
        case 'ADMIN':
          this.router.navigate(['/dashboard']);
          break;
        case 'TECHNICALSTAFF':
          this.router.navigate(['/technical']);
          break;
        case 'MANAGER':
          this.router.navigate(['/manager']);
          break;
        default:
          this.router.navigate(['/']);
          break;
      }

      return false;
    }

    // Not authenticated, allow access to auth pages
    return true;
  }
}
