import { animate, state, style, transition, trigger } from '@angular/animations';
import { Component, HostListener, OnInit } from '@angular/core';
import { NavigationEnd, Router } from '@angular/router';
import { BaseListResponse } from 'src/app/core/models/base-response.model';
import { AuthenticationService } from 'src/app/core/services/authentication.service';
import { NotificationService } from 'src/app/core/services/notification.service';
import { Notification } from 'src/app/core/models/notification.model';

interface Route {
  path: string;
  label: string;
  role?: string[];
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
export class HomeHeaderComponent implements OnInit {
  isMobileMenuOpen = false;
  isDropdownOpen = false;
  isHeaderVisible = true;
  lastScrollPosition = 0;
  notifications: Notification[] = [];
  filteredNotifications: Notification[] = [];
  showNotificationPopover = false;
  selectedNotification: Notification | null = null;
  showNotificationDetailModal = false;
  totalCount: number = 0;
  unreadCount: number = 0;
  activeNotificationTab: 'all' | 'unread' = 'all';

  navigationItems = [
    { label: 'Trang chủ', path: '/landing/home', active: false },
    { label: 'Sản phẩm', path: '/landing/products', active: false },
    { label: 'Phần mềm', path: '/landing/software', active: false },
    { label: 'Bảng giá', path: '/landing/pricing', active: false },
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

    const menuItems: Route[] = [
      {
        path: '/my-organization/dashboard',
        label: 'Bảng quản lý',
        role: ['CUSTOMER'],
      },
      {
        path: '/profile',
        label: 'Hồ sơ của bạn',
      },
      {
        path: '/settings',
        label: 'Cài đặt',
      },
      {
        path: '/auth/sign-in',
        label: 'Đăng xuất',
        action: (): void => {
          this.authService.logOut();
          this.router.navigate(['/auth/sign-in']);
        },
      },
    ];

    // Filter menu items based on user role
    return menuItems.filter((item) => !item.role || item.role.includes(this.userRole || ''));
  }

  constructor(private authService: AuthenticationService, private router: Router, private notificationService: NotificationService) {
    this.router.events.subscribe((event) => {
      if (event instanceof NavigationEnd) {
        this.updateActiveRoute(event.urlAfterRedirects);
      }
    });
  }

  ngOnInit(): void {
    if (this.isAuthenticated) {
      this.fetchNotificationsInBackground();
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

  handleMenuItemClick(route: Route): void {
    if (route.action) {
      route.action();
    } else {
      void this.router.navigate([route.path]);
    }
    this.isDropdownOpen = false;
  }

  private fetchNotificationsInBackground(): void {
    this.notificationService.getAllNotifications().subscribe({
      next: (response: BaseListResponse<Notification>) => {
        if (response.success) {
          this.notifications = response.data;
          this.totalCount = response.totalCount;
          this.unreadCount = this.notifications.filter(n => !n.isRead).length;
          this.filterNotifications();
        }
      },
      error: error => {
        console.error('Error fetching notifications in background', error);
      }
    });
  }

  toggleNotificationsPopover(): void {
    this.showNotificationPopover = !this.showNotificationPopover;
    if (this.showNotificationPopover) {
      this.filterNotifications();
    }
  }

  setActiveNotificationTab(tab: 'all' | 'unread'): void {
    this.activeNotificationTab = tab;
    this.filterNotifications();
  }

  filterNotifications(): void {
    if (this.activeNotificationTab === 'all') {
      this.filteredNotifications = this.notifications;
    } else {
      this.filteredNotifications = this.notifications.filter(notification => !notification.isRead);
    }
  }

  onNotificationClick(notification: Notification): void {
    this.notificationService.markNotificationAsRead(notification.id).subscribe({
      next: () => {
        notification.isRead = true;
        this.fetchNotificationsInBackground();
        this.unreadCount = Math.max(0, this.unreadCount - 1);
        this.selectedNotification = notification;
        this.showNotificationDetailModal = true;
        if (this.activeNotificationTab === 'unread') {
          this.filterNotifications();
        }
      },
      error: (err) => {
        console.error('Error marking notification as read', err);
      }
    });
  }

  closeNotificationDetailModal(): void {
    this.showNotificationDetailModal = false;
    this.selectedNotification = null;
  }
}