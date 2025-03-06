import { animate, state, style, transition, trigger } from '@angular/animations';
import { Component, HostListener, OnInit } from '@angular/core';
import { NavigationEnd, Router } from '@angular/router';
import { AuthenticationService } from 'src/app/core/services/authentication.service';
import { ThemeService } from 'src/app/core/services/theme.service';

interface Route {
  path: string;
  label: string;
  icon?: string;
  role?: string[];
  action?: () => void;
}

interface UserData {
  name: string;
  avatar: string;
  role: string;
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
    trigger('openClose', [
      state(
        'open',
        style({
          opacity: 1,
          transform: 'translateY(0)',
          visibility: 'visible',
        }),
      ),
      state(
        'closed',
        style({
          opacity: 0,
          transform: 'translateY(-20px)',
          visibility: 'hidden',
        }),
      ),
      transition('open => closed', [animate('0.2s')]),
      transition('closed => open', [animate('0.2s')]),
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
export class HomeHeaderComponent implements OnInit {
  isMobileMenuOpen = false;
  isDropdownOpen = false;
  isHeaderVisible = true;
  lastScrollPosition = 0;

  // User information
  currentUser: UserData = {
    name: '',
    avatar: '',
    role: '',
  };

  navigationItems = [
    { label: 'Trang chủ', path: '/landing/home', active: false },
    { label: 'Sản phẩm', path: '/landing/products', active: false },
    { label: 'Phần mềm', path: '/landing/software', active: false },
    { label: 'Bảng giá', path: '/landing/pricing', active: false },
  ];

  // Theme colors and mode
  themeColors = [
    { name: 'base', code: '#e11d48' },
    { name: 'yellow', code: '#f59e0b' },
    { name: 'green', code: '#22c55e' },
    { name: 'blue', code: '#3b82f6' },
    { name: 'orange', code: '#ea580c' },
    { name: 'red', code: '#cc0022' },
    { name: 'violet', code: '#6d28d9' },
  ];

  // Profile menu items
  profileMenu: Route[] = [
    {
      label: 'Bảng quản lý',
      path: '/my-organization/dashboard',
      icon: './assets/icons/heroicons/outline/home.svg',
      role: ['CUSTOMER'],
    },
    {
      label: 'Hồ sơ của bạn',
      path: '/profile',
      icon: './assets/icons/heroicons/outline/user.svg',
    },
    {
      label: 'Cài đặt',
      path: '/settings',
      icon: './assets/icons/heroicons/outline/cog-6-tooth.svg',
    },
    {
      label: 'Đăng xuất',
      path: '/auth/sign-in',
      icon: './assets/icons/heroicons/outline/logout.svg',
      action: (): void => {
        this.authService.logOut();
        this.router.navigate(['/auth/sign-in']);
      },
    },
  ];

  get userRole(): string | null {
    return this.authService.getRoleFromToken();
  }

  get isAuthenticated(): boolean {
    return this.authService.isAuthenticated;
  }

  get routes(): Route[] {
    if (!this.isAuthenticated) {
      return [
        {
          path: '/auth/sign-in',
          label: 'Đăng nhập',
          action: () => this.router.navigate(['/auth/sign-in']),
        },
      ];
    }

    // Filter menu items based on user role
    return this.profileMenu.filter((item) => !item.role || item.role.includes(this.userRole || ''));
  }

  constructor(private authService: AuthenticationService, private router: Router, public themeService: ThemeService) {
    this.router.events.subscribe((event) => {
      if (event instanceof NavigationEnd) {
        this.updateActiveRoute(event.urlAfterRedirects);
      }
    });
  }

  ngOnInit(): void {
    // Get current user data
    this.getCurrentUser();
  }

  private getCurrentUser(): void {
    const user = this.authService.currentUserValue;
    if (user) {
      const email = this.authService.getEmailFromToken() || user.email || '';
      const role = this.authService.getRoleFromToken() || user.role || '';

      this.currentUser = {
        name: email.split('@')[0],
        avatar: 'assets/avatars/avt-01.jpg',
        role: role,
      };
    } else {
      this.currentUser = {
        name: 'Guest',
        avatar: 'assets/avatars/avt-01.jpg',
        role: 'Guest',
      };
    }
  }

  private updateActiveRoute(currentPath: string): void {
    this.navigationItems = this.navigationItems.map((item) => ({
      ...item,
      active: currentPath.startsWith(item.path) && item.path !== '#',
    }));
  }

  @HostListener('window:scroll', ['$event'])
  onWindowScroll(): void {
    const currentScrollPosition = window.scrollY;
    const scrollThreshold = 100;

    if (currentScrollPosition > scrollThreshold) {
      this.isHeaderVisible = currentScrollPosition < this.lastScrollPosition;
    } else {
      this.isHeaderVisible = true;
    }

    this.lastScrollPosition = currentScrollPosition;
  }

  toggleMobileMenu(): void {
    this.isMobileMenuOpen = !this.isMobileMenuOpen;
  }

  toggleDropdown(): void {
    this.isDropdownOpen = !this.isDropdownOpen;
  }

  toggleThemeMode(): void {
    this.themeService.theme.update((theme) => {
      const mode = !this.themeService.isDark ? 'dark' : 'light';
      return { ...theme, mode: mode };
    });
  }

  toggleThemeColor(color: string): void {
    this.themeService.theme.update((theme) => {
      return { ...theme, color: color };
    });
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
