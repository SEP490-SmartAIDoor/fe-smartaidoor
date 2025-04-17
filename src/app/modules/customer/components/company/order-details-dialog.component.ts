import { Component, EventEmitter, Input, Output } from '@angular/core';
import { Order } from 'src/app/core/models/order.model';
import { Subscription } from 'src/app/core/models/subscription.model';

@Component({
  selector: 'app-order-details-dialog',
  templateUrl: './order-details-dialog.component.html',
})
export class OrderDetailsDialogComponent {
  @Input() order!: Order;
  @Output() dialogClosed = new EventEmitter<void>();

  closeDialog(): void {
    this.dialogClosed.emit();
  }

  // Format price to add thousand separators
  formatPrice(price: number): string {
    return price.toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  }

  // Get durationMonths from the first subscription with subscriptionType: null
  getDurationMonths(): number | undefined {
    const subscription = this.order.subscriptions?.find((sub: Subscription) => sub.subscriptionType === null);
    return subscription?.durationMonths;
  }

}