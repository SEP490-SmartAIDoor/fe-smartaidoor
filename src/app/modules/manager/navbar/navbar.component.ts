import { Component, HostListener, OnInit } from '@angular/core';
import { Router } from '@angular/router';
import { AuthenticationService } from 'src/app/core/services/authentication.service';
import { MenuService } from '../layout/services/menu.service';
import { NotificationService } from 'src/app/core/services/notification.service';
import { Notification } from 'src/app/core/models/notification.model';
import { BaseListResponse } from 'src/app/core/models/base-response.model';

@Component({
  selector: 'app-manager-navbar',
  templateUrl: './navbar.component.html',
  styleUrls: ['./navbar.component.scss'],
})
export class ManagerNavbarComponent implements OnInit {
  isMobileMenuOpen = false;
  notifications: Notification[] = [];
  filteredNotifications: Notification[] = [];
  showNotificationPopover = false;
  selectedNotification: Notification | null = null;
  showNotificationDetailModal = false;
  totalCount: number = 0;
  unreadCount: number = 0;
  activeNotificationTab: 'all' | 'unread' = 'all';

  constructor(
    public menuService: MenuService,
    private notificationService: NotificationService,
    private authService: AuthenticationService,
    private router: Router,
  ) {}

  ngOnInit(): void {
    this.fetchNotificationsInBackground();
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
  }

  private fetchNotificationsInBackground(): void {
    this.notificationService.getAllNotifications().subscribe({
      next: (response: BaseListResponse<Notification>) => {
        if (response.success) {
          this.notifications = response.data;
          this.totalCount = response.totalCount;
          this.unreadCount = this.notifications.filter((n) => !n.isRead).length;
          this.filterNotifications();
        }
      },
      error: (error) => {
        console.error('Error fetching notifications in background', error);
      },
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
      this.filteredNotifications = this.notifications.filter((notification) => !notification.isRead);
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
      },
    });
  }

  closeNotificationDetailModal(): void {
    this.showNotificationDetailModal = false;
    this.selectedNotification = null;
  }
}
