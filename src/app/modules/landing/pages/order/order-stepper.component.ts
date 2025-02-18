import { Component, OnInit, ViewChild } from '@angular/core';
import { Subscription } from 'src/app/core/models/subscription.model';
import { Organization } from 'src/app/core/models/organization.model';
import { Company } from 'src/app/core/models/company.model';
import { Order } from 'src/app/core/models/order.model';
import { ActivatedRoute, Router } from '@angular/router';
import { PaymentComponent } from './components/payment/payment.component';
import { OrderService } from 'src/app/core/services/order.service';
import { Guid } from 'guid-typescript';

@Component({
  selector: 'app-order-stepper',
  templateUrl: './order-stepper.component.html',
})
export class OrderStepperComponent implements OnInit {
  currentStep = 1;
  selectedSubscription: Subscription | null = null;
  selectedOrganization: Organization | null = null;
  selectedCompany: Company | null = null;
  createdOrder: Order | null = null;
  paymentUrl: string = '';
  selectedPaymentMethod: 'MOMO' | 'VNPAY' | null = null;

  @ViewChild(PaymentComponent) paymentComponent!: PaymentComponent;

  steps = [
    { id: 1, label: 'Chọn Subscription' },
    { id: 2, label: 'Thông Tin Cần Thiết' },
    { id: 3, label: 'Xác nhận & Tạo Order' },
    { id: 4, label: 'Thanh toán' },
  ];

  constructor(private route: ActivatedRoute, private router: Router, private orderService: OrderService) {}

  ngOnInit(): void {
    console.log('OrderStepperComponent Loaded');
    console.log('Current URL:', this.router.url);

    // Bỏ code auto-step2 if subscriptionId
  }

  prevStep(): void {
    if (this.currentStep > 1) {
      this.currentStep--;
    }
  }

  // Khi chọn xong subscription
  onSubscriptionSelected(subscription: Subscription): void {
    console.log('✅ Received Subscription:', subscription);
    this.selectedSubscription = subscription;
    this.nextStep();
  }

  onOrganizationSelected(org: Organization): void {
    this.selectedOrganization = org;
    this.nextStep();
  }

  onCompanySelected(company: Company): void {
    this.selectedCompany = company;
    this.nextStep();
  }

  onOrderCreated(order: Order): void {
    this.createdOrder = order;
    this.nextStep();
  }

  onPaymentCompleted(paymentUrl: string): void {
    window.location.href = paymentUrl;
  }

  confirmPayment(): void {
    if (!this.paymentComponent) {
      console.error('❌ PaymentComponent chưa được khởi tạo!');
      return;
    }
    this.paymentComponent.confirmPayment();
  }

  canProceed(): boolean {
    switch (this.currentStep) {
      case 1:
        return !!this.selectedSubscription;
      case 2:
        return !!this.selectedOrganization && !!this.selectedCompany;
      case 3:
        return !!this.createdOrder;
      case 4:
        return !!this.selectedPaymentMethod;
      default:
        return false;
    }
  }
  calculateProgressLineWidth(): number {
    // Calculate the width of the progress line based on current step
    // We want the line to be fully colored up to the PREVIOUS step
    return ((this.currentStep - 1) / (this.steps.length - 1)) * 100;
  }
  // order-stepper.component.ts
  nextStep(): void {
    // 1. Kiểm tra step
    if (this.currentStep === 2) {
      // 2. Kiểm tra subscription, org, company
      if (!this.selectedSubscription || !this.selectedOrganization || !this.selectedCompany) {
        // show toast / error
        return;
      }

      // 3. Hiển thị confirm dialog
      if (!confirm('Bạn có chắc muốn tạo đơn hàng này?')) {
        return; // Người dùng hủy
      }

      // 4. Chuẩn bị orderRequest
      if (!this.selectedSubscription.id || !this.selectedCompany.id) {
        // show toast / error
        return;
      }
      const orderRequest = {
        subscriptionIDs: [this.selectedSubscription.id as Guid],
        companyId: this.selectedCompany.id as Guid,
      };

      // 5. Gọi API createOrder
      this.orderService.createOrder(orderRequest).subscribe({
        next: (res) => {
          if (res.success) {
            // Lưu order
            this.createdOrder = res.data;
            // Chuyển sang step 3
            this.currentStep = 3;
          } else {
            // show toast / error
          }
        },
        error: (err) => {
          // show toast / error
        },
      });
    } else {
      // Các step khác, logic cũ
      if (this.canProceed()) {
        this.currentStep++;
      }
    }
  }
}
