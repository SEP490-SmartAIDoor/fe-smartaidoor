import { Component, ElementRef, HostListener, OnInit, ViewChild } from '@angular/core';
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
  private isProcessingToggle = false;
  // Thêm ViewChild để tham chiếu tới menu button
  @ViewChild('menuButton') menuButton?: ElementRef;

  constructor(
    public menuService: MenuService,
    private notificationService: NotificationService,
    private authService: AuthenticationService,
    private router: Router,
    private elementRef: ElementRef, // Thêm ElementRef để kiểm tra khi click
  ) {}

  ngOnInit(): void {
    this.fetchNotificationsInBackground();
  }

  // Check authentication status
  get isAuthenticated(): boolean {
    return this.authService.isAuthenticated;
  }

  toggleMobileMenu(event?: MouseEvent): void {
    if (this.isProcessingToggle) return;

    this.isProcessingToggle = true;

    if (event) {
      event.preventDefault();
      event.stopPropagation();
    }

    this.isMobileMenuOpen = !this.isMobileMenuOpen;

    setTimeout(() => {
      this.isProcessingToggle = false;
    }, 50);
  }

  @HostListener('document:click', ['$event'])
  onDocumentClick(event: MouseEvent): void {
    if (this.isProcessingToggle) return;

    const target = event.target as HTMLElement;
    const menuButtonEl = this.menuButton?.nativeElement;

    if (
      this.isMobileMenuOpen &&
      !this.elementRef.nativeElement.querySelector('.mobile-menu')?.contains(target) &&
      menuButtonEl !== target &&
      !menuButtonEl?.contains(target)
    ) {
      setTimeout(() => {
        this.isMobileMenuOpen = false;
      }, 10);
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
