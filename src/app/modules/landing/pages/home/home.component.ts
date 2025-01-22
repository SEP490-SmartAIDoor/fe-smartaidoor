import { ChangeDetectionStrategy, Component } from '@angular/core';
import { animate, style, transition, trigger } from '@angular/animations';
import { AuthenticationService } from 'src/app/core/services/authentication.service';
import { Router } from '@angular/router';

interface Route {
  path: string;
  label: string;
  action?: () => void;
}

@Component({
  selector: 'app-home',
  templateUrl: './home.component.html',
  styleUrls: ['./home.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
  animations: [
    trigger('dropdownAnimation', [
      transition(':enter', [
        style({
          opacity: 0,
          transform: 'scale(0.95)',
        }),
        animate(
          '100ms ease-out',
          style({
            opacity: 1,
            transform: 'scale(1)',
          }),
        ),
      ]),
      transition(':leave', [
        style({
          opacity: 1,
          transform: 'scale(1)',
        }),
        animate(
          '75ms ease-in',
          style({
            opacity: 0,
            transform: 'scale(0.95)',
          }),
        ),
      ]),
    ]),
  ],
})
export class HomeComponent {
  isDropdownOpen = false;

  get routes(): Route[] {
    const baseItems = [
      { path: '/profile', label: 'Your Profile' },
      { path: '/settings', label: 'Settings' },
    ];

    if (this.authService.isAuthenticated) {
      return [
        ...baseItems,
        {
          path: '#',
          label: 'Sign out',
          action: () => this.authService.logOut(),
        },
      ];
    } else {
      return [
        ...baseItems,
        {
          path: '/auth/sign-in',
          label: 'Sign in',
          action: () => void this.router.navigate(['/auth/sign-in']),
        },
      ];
    }
  }

  constructor(public authService: AuthenticationService, private router: Router) {}

  toggleDropdown(): void {
    this.isDropdownOpen = !this.isDropdownOpen;
  }

  closeDropdown(): void {
    this.isDropdownOpen = false;
  }

  onClickOutside(event: MouseEvent): void {
    const target = event.target as HTMLElement;
    if (!target.closest('.dropdown-container')) {
      this.closeDropdown();
    }
  }

  handleMenuItemClick(item: Route): void {
    if (item.action) {
      item.action();
    } else {
      void this.router.navigate([item.path]);
    }
    this.closeDropdown();
  }
}
