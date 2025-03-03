import { Component, EventEmitter, Input, Output } from '@angular/core';
import { Notification } from 'src/app/core/models/notification.model';

@Component({
  selector: 'app-notification-modal',
  templateUrl: './notification-modal.component.html',
  styleUrls: ['./notification-modal.component.scss']
})
export class NotificationModalComponent {
  @Input() notifications: Notification[] = [];
  @Output() closeModal = new EventEmitter<void>();

  onClose(): void {
    this.closeModal.emit();
  }
}
