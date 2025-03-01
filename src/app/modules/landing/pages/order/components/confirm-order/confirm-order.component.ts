import { Component, EventEmitter, Input, Output } from '@angular/core';
import { OrderService } from 'src/app/core/services/order.service';
import { toast } from 'ngx-sonner';
import { Order } from 'src/app/core/models/order.model';

@Component({
  selector: 'app-confirm-order',
  templateUrl: './confirm-order.component.html',
})
export class ConfirmOrderComponent {
  @Input() subscription: any;
  @Input() company: any;
  @Output() orderCreated = new EventEmitter<Order>();
  isLoading = false;

  constructor(private orderService: OrderService) {}

  createOrder(): void {
    if (!this.subscription || !this.company) {
      toast.error('❌ Vui lòng chọn Subscription và Công ty trước khi tạo đơn hàng!');
      return;
    }

    const orderRequest = {
      subscriptionIDs: [this.subscription.id],
      companyId: this.company.id,
    };

    this.isLoading = true;
    this.orderService.createOrder(orderRequest).subscribe({
      next: (response) => {
        if (response.success) {
          toast.success('✅ Đơn hàng đã được tạo thành công!');
          this.orderCreated.emit(response.data);
        } else {
          toast.error(response.message || '❌ Có lỗi xảy ra khi tạo đơn hàng.');
        }
        this.isLoading = false;
      },
      error: (error) => {
        console.error('❌ Lỗi khi tạo đơn hàng:', error);
        toast.error('❌ Không thể tạo đơn hàng, vui lòng thử lại!');
        this.isLoading = false;
      },
    });
  }
}
