import { ChangeDetectionStrategy, Component, EventEmitter, Input, Output } from '@angular/core';
import { InvoiceResponse } from 'src/app/core/models/invoice-response';
import { Subscription } from 'src/app/core/models/subscription.model';

@Component({
  selector: 'app-invoice-details-dialog',
  templateUrl: './invoice-details-dialog.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class InvoiceDetailsDialogComponent {
  @Input() data!: InvoiceResponse;
  @Output() dialogClosed = new EventEmitter<void>();

  closeDialog(): void {
    this.dialogClosed.emit();
  }

  // Format price to add thousand separators
  formatPrice(price: number): string {
    return price.toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  }

  getDurationMonths(): number | undefined {
    const subscription = (this.data.subscriptions as Subscription[])?.find(
      (sub: Subscription) => sub.subscriptionType === null,
    );
    return subscription?.durationMonths;
  }

  getPaymentStatusText(status: string): string {
    const statusMap: { [key: string]: string } = {
      FAILED: 'Thất bại',
      COMPLETED: 'Hoàn thành',
      PENDING: 'Đang chờ',
    };
    return statusMap[status] || status;
  }

  getOrderStatusText(status: string): string {
    const statusMap: { [key: string]: string } = {
      CANCELLED: 'Đã hủy',
      COMPLETED: 'Hoàn thành',
      PENDING: 'Đang chờ',
    };
    return statusMap[status] || status;
  }
}
