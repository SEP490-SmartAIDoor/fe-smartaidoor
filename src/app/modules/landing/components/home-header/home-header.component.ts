import { animate, state, style, transition, trigger } from '@angular/animations';
import { Component, HostListener } from '@angular/core';
import { Router } from '@angular/router';
import { AuthenticationService } from 'src/app/core/services/authentication.service';

interface Route {
  path: string;
  label: string;
  action?: () => void;
}

@Component({
  selector: 'app-home-header',
  templateUrl: './home-header.component.html',
  styleUrls: ['./home-header.component.scss'],
  animations: [
    trigger('headerAnimation', [
      state(
        'visible',
        style({
          transform: 'translateY(0)',
          opacity: 1,
        }),
      ),
      state(
        'hidden',
        style({
          transform: 'translateY(-100%)',
          opacity: 0,
        }),
      ),
      transition('visible => hidden', [animate('200ms ease-out')]),
      transition('hidden => visible', [animate('250ms ease-in')]),
    ]),
    trigger('dropdownAnimation', [
      transition(':enter', [
        style({ opacity: 0, transform: 'scale(0.95)' }),
        animate('100ms ease-out', style({ opacity: 1, transform: 'scale(1)' })),
      ]),
      transition(':leave', [animate('75ms ease-in', style({ opacity: 0, transform: 'scale(0.95)' }))]),
    ]),
    trigger('mobileMenuAnimation', [
      transition(':enter', [
        style({ opacity: 0, transform: 'translateY(-10px)' }),
        animate('150ms ease-out', style({ opacity: 1, transform: 'translateY(0)' })),
      ]),
      transition(':leave', [animate('100ms ease-in', style({ opacity: 0, transform: 'translateY(-10px)' }))]),
    ]),
  ],
})
export class HomeHeaderComponent {
  isMobileMenuOpen = false;
  isDropdownOpen = false;
  isHeaderVisible = true;
  lastScrollPosition = 0;

  navigationItems = [
    { label: 'Bảng điều khiển', path: '/dashboard', active: true },
    { label: 'Trang chủ', path: '/home', active: false },
    { label: 'Bảng giá', path: '/home/pricing', active: false },
    { label: 'Về chúng tôi', path: '#', active: false },
  ];

  get routes(): Route[] {
    const baseItems: Route[] = [
      { path: '/profile', label: 'Hồ sơ của bạn' },
      { path: '/settings', label: 'Cài đặt' },
    ];

    if (this.authService.isAuthenticated) {
      return [
        ...baseItems,
        {
          path: '/auth/sign-in',
          label: 'Đăng xuất',
          action: () => this.authService.logOut(),
        },
      ];
    } else {
      return [
        ...baseItems,
        {
          path: '/auth/sign-in',
          label: 'Đăng nhập',
          action: () => void this.router.navigate(['/auth/sign-in']),
        },
      ];
    }
  }

  constructor(private authService: AuthenticationService, private router: Router) {}

  @HostListener('window:scroll', ['$event'])
  onWindowScroll(): void {
    const currentScrollPosition = window.pageYOffset;

    // Show header when scrolling up or at the top
    if (currentScrollPosition < this.lastScrollPosition || currentScrollPosition < 50) {
      this.isHeaderVisible = true;
    } else {
      this.isHeaderVisible = false;
    }

    this.lastScrollPosition = currentScrollPosition;
  }

  toggleMobileMenu(): void {
    this.isMobileMenuOpen = !this.isMobileMenuOpen;
  }

  toggleDropdown(): void {
    this.isDropdownOpen = !this.isDropdownOpen;
  }

  handleMenuItemClick(route: Route): void {
    if (route.action) {
      route.action();
    } else {
      void this.router.navigate([route.path]);
    }
    this.isDropdownOpen = false;
  }
}
