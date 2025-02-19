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
  isConfirmDialogOpen = false;

  @ViewChild(PaymentComponent) paymentComponent!: PaymentComponent;

  steps = [
    { id: 1, label: 'Chọn Subscription' },
    { id: 2, label: 'Thông Tin Cần Thiết' },
    { id: 3, label: 'Xác nhận & Thanh Toán' },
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

  onOrganizationSelected(org: Organization | null): void {
    console.log('🏢 Organization selected:', org);
    this.selectedOrganization = org;
  }

  onCompanySelected(company: Company | null): void {
    console.log('🏭 Company selected:', company);
    this.selectedCompany = company;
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
    console.log('🔍 Debugging canProceed():', {
      currentStep: this.currentStep,
      selectedSubscription: this.selectedSubscription,
      selectedOrganization: this.selectedOrganization,
      selectedCompany: this.selectedCompany,
      createdOrder: this.createdOrder,
      selectedPaymentMethod: this.selectedPaymentMethod,
    });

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
    if (this.currentStep === 2) {
      if (!this.selectedSubscription || !this.selectedOrganization || !this.selectedCompany) {
        console.warn('⚠️ Thiếu thông tin để tạo đơn hàng!');
        return;
      }

      // 🛠 Mở Dialog thay vì gọi API ngay
      this.isConfirmDialogOpen = true;
      return;
    }

    if (this.canProceed()) {
      this.currentStep++;
    }
  }

  confirmCreateOrder(): void {
    // 🛠 Khi người dùng nhấn "Accept", tiến hành tạo đơn hàng
    this.isConfirmDialogOpen = false;

    const orderRequest = {
      subscriptionIDs: [this.selectedSubscription!.id as Guid],
      companyId: this.selectedCompany!.id as Guid,
    };

    this.orderService.createOrder(orderRequest).subscribe({
      next: (res) => {
        if (res.success) {
          this.createdOrder = res.data;
          this.currentStep = 3;
        } else {
          console.error('❌ Lỗi khi tạo đơn hàng:', res.message);
        }
      },
      error: (err) => {
        console.error('❌ Lỗi API:', err);
      },
    });
  }
  closeConfirmDialog(): void {
    this.isConfirmDialogOpen = false; // Đóng dialog nếu người dùng nhấn "Cancel"
  }
}
