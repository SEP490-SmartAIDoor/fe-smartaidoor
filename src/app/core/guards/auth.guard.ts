import { Injectable } from '@angular/core';
import { ActivatedRouteSnapshot, CanActivate, Router, RouterStateSnapshot } from '@angular/router';
import { AuthenticationService } from '../services/authentication.service';

@Injectable({ providedIn: 'root' })
export class AuthGuard implements CanActivate {
  constructor(private router: Router, private authService: AuthenticationService) {}

  canActivate(route: ActivatedRouteSnapshot, state: RouterStateSnapshot): boolean {
    const user = this.authService.currentUserValue;
    if (user) {
      const requiredRole = route.data['role'];
      const userRole = this.authService.getRoleFromToken()?.toUpperCase();

      if (!requiredRole || userRole === requiredRole) {
        return true;
      }
    }

    this.router.navigate(['/auth/sign-in'], { queryParams: { returnUrl: state.url } });
    return false;
  }
}
