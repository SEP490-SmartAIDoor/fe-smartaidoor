import { Component, OnInit } from '@angular/core';
import { MenuService } from '../../services/menu.service';
import { NavbarMobileComponent } from './navbar-mobile/navbar-mobilecomponent';
import { ProfileMenuComponent } from './profile-menu/profile-menu.component';
import { NavbarMenuComponent } from './navbar-menu/navbar-menu.component';
import { AngularSvgIconModule } from 'angular-svg-icon';
import { AuthenticationService } from 'src/app/core/services/authentication.service';
import { BaseListResponse } from 'src/app/core/models/base-response.model';
import { NotificationService } from 'src/app/core/services/notification.service';
import { Notification } from 'src/app/core/models/notification.model';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-navbar',
  templateUrl: './navbar.component.html',
  styleUrls: ['./navbar.component.scss'],
  standalone: true,
  imports: [
    AngularSvgIconModule,
    NavbarMenuComponent,
    ProfileMenuComponent,
    NavbarMobileComponent,
    CommonModule
  ],
})
export class NavbarComponent implements OnInit {
  notifications: Notification[] = [];
  filteredNotifications: Notification[] = [];
  showNotificationPopover = false;
  selectedNotification: Notification | null = null;
  showNotificationDetailModal = false;
  totalCount: number = 0;
  unreadCount: number = 0;
  activeNotificationTab: 'all' | 'unread' = 'all';
  constructor(private menuService: MenuService, private authService: AuthenticationService, private notificationService: NotificationService) { }

  ngOnInit(): void {
    if (this.isAuthenticated) {
      this.fetchNotificationsInBackground();
    }
  }

  public toggleMobileMenu(): void {
    this.menuService.showMobileMenu = true;
  }

  get isAuthenticated(): boolean {
    return this.authService.isAuthenticated;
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