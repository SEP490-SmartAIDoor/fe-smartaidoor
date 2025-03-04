import { Component, EventEmitter, Input, Output } from '@angular/core';
import { finalize } from 'rxjs';
import { Notification } from 'src/app/core/models/notification.model';
import { NotificationService } from 'src/app/core/services/notification.service';

@Component({
  selector: 'app-notification-modal',
  templateUrl: './notification-modal.component.html',
  styleUrls: ['./notification-modal.component.scss']
})
export class NotificationModalComponent {
  @Input() notifications: Notification[] = [];
  @Output() closeModal = new EventEmitter<void>();

  constructor(private notificationService: NotificationService) {}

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
