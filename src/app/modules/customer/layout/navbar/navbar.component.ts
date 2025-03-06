import { Component, HostListener } from '@angular/core';
import { Component, OnInit } from '@angular/core';
import { MenuService } from '../services/menu.service';
import { NavigationEnd, Router } from '@angular/router';
import { AuthenticationService } from 'src/app/core/services/authentication.service';
import { Notification } from 'src/app/core/models/notification.model';
import { NotificationService } from 'src/app/core/services/notification.service';
import { BaseListResponse } from 'src/app/core/models/base-response.model';

@Component({
  selector: 'app-customer-navbar',
  templateUrl: './navbar.component.html',
  styleUrls: ['./navbar.component.scss'],
})
export class NavbarComponent {
  isMobileMenuOpen = false;
export class NavbarComponent implements OnInit {
  isDropdownOpen = false;
  showNotificationPopover = false;
  notifications: Notification[] = [];
  selectedNotification: Notification | null = null;
  showNotificationDetailModal = false;
  totalCount: number = 0;

  constructor(public menuService: MenuService, private authService: AuthenticationService, private router: Router) {}
  constructor(
    public menuService: MenuService,
    private authService: AuthenticationService,
    private router: Router,
    private notificationService: NotificationService
  ) {
    this.router.events.subscribe(event => {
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
  // Định nghĩa các menu item cho dropdown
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

    return [
      {
        path: '/my-organization/dashboard',
        label: 'Bảng quản lý',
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
  }

  updateActiveRoute(currentPath: string): void {
    // Cập nhật trạng thái active cho các mục navigation
    // (Ví dụ: bạn có thể duyệt qua navigationItems và set active theo currentPath)
  }

  // Mở/đóng dropdown
  toggleDropdown(): void {
    this.isDropdownOpen = !this.isDropdownOpen;
  }

  // Xử lý khi click vào 1 mục trong dropdown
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
        }
      },
      error: error => {
        console.error('Error fetching notifications in background', error);
      }
    });
  }

  toggleNotificationsPopover(): void {
    this.showNotificationPopover = !this.showNotificationPopover;
  }

  onNotificationClick(notification: Notification): void {
    this.notificationService.markNotificationAsRead(notification.id).subscribe({
      next: () => {
        notification.isRead = true;
        this.selectedNotification = notification;
        this.showNotificationDetailModal = true;
        this.showNotificationPopover = false;
      },
      error: (err) => {
        console.error('Error marking notification as read', err);
      }
    });
  }
}
