import { Component, EventEmitter, Input, OnChanges, Output, SimpleChanges } from '@angular/core';
import { finalize } from 'rxjs';
import { Notification } from 'src/app/core/models/notification.model';
import { NotificationService } from 'src/app/core/services/notification.service';

@Component({
  selector: 'app-notification-modal',
  templateUrl: './notification-modal.component.html',
  styleUrls: ['./notification-modal.component.scss']
})
export class NotificationModalComponent implements OnChanges {
  @Input() notifications: Notification[] = [];
  @Output() closeModal = new EventEmitter<void>();

  isExpiringSoon = false;
  isExpired = false;
  isGeneral = false;

  constructor(private notificationService: NotificationService) {}

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['notifications'] && this.notifications && this.notifications.length > 0) {
      this.determineNotificationType();
    }
  }

  determineNotificationType(): void {
    if (this.notifications && this.notifications.length > 0) {
      const notificationType = this.notifications[0].notificationType;
      this.isExpiringSoon = notificationType === 'SubscriptionExpiringSoon';
      this.isExpired = notificationType === 'SubscriptionExpired';
      this.isGeneral = notificationType === 'General';
    }
  }

  onClose(): void {
    this.closeModal.emit();
  }

  dismissNotification(): void {
    this.notificationService.dismissNotifications()
      .pipe(finalize(() => {
        this.onClose();
      }))
      .subscribe({
        next: (res) => {
          console.log('All notifications dismissed', res);
        },
        error: (err) => {
          console.error('Error dismissing notifications', err);
        }
      });
  }
}