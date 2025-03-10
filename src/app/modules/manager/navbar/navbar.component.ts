import { Component, HostListener } from '@angular/core';
import { Router } from '@angular/router';
import { AuthenticationService } from 'src/app/core/services/authentication.service';
import { MenuService } from '../layout/services/menu.service';

@Component({
  selector: 'app-manager-navbar',
  templateUrl: './navbar.component.html',
  styleUrls: ['./navbar.component.scss'],
})
export class ManagerNavbarComponent {
  isMobileMenuOpen = false;

  constructor(public menuService: MenuService, private authService: AuthenticationService, private router: Router) {}

  // Check authentication status
  get isAuthenticated(): boolean {
    return this.authService.isAuthenticated;
  }

  // Toggle mobile menu
  toggleMobileMenu(): void {
    this.isMobileMenuOpen = !this.isMobileMenuOpen;
  }

  // Close mobile menu when clicking outside
  @HostListener('document:click', ['$event'])
  onDocumentClick(event: MouseEvent): void {
    const target = event.target as HTMLElement;
    // Check if click is outside the burger menu and its button
    if (
      this.isMobileMenuOpen &&
      !target.closest('.mobile-menu') &&
      !target.closest('button[aria-label="Toggle menu"]')
    ) {
      this.isMobileMenuOpen = false;
    }
  }

  // Logout handler
  logout(): void {
    this.authService.logOut();
    this.router.navigate(['/auth/sign-in']);
    this.isMobileMenuOpen = false; // Close menu after logout
  }
}
