import { Subscription } from 'src/app/core/models/subscription.model';
import { Organization } from 'src/app/core/models/organization.model';
import { Company } from 'src/app/core/models/company.model';
import { Order } from 'src/app/core/models/order.model';
import { PaymentComponent } from './components/payment/payment.component';
import { OrderService } from 'src/app/core/services/order.service';
import { OrganizationService } from 'src/app/core/services/organization.service';
import { CompanyService } from 'src/app/core/services/company.service';
import { UserService } from 'src/app/core/services/user.service';
import { Guid } from 'guid-typescript';
import { Component, ViewChild } from '@angular/core';

interface Step {
  id: number;
  label: string;
  description?: string;
}
@Component({
  selector: 'app-order-stepper',
  templateUrl: './order-stepper.component.html',
})
export class OrderStepperComponent {
  currentStep = 1;
  selectedSubscription: Subscription | null = null;
  selectedOrganization: Organization | null = null;
  selectedCompany: Company | null = null;
  createdOrder: Order | null = null;
  userName: string | null = null;
  selectedPaymentMethod: 'MOMO' | 'VNPAY' | null = null;
  isConfirmDialogOpen = false;
  isLoading = false;

  @ViewChild(PaymentComponent) paymentComponent!: PaymentComponent;

  steps: Step[] = [
    {
      id: 1,
      label: 'Chọn Subscription',
      description: 'Chọn gói dịch vụ phù hợp', // optional
    },
    {
      id: 2,
      label: 'Thông Tin Cần Thiết',
      description: 'Điền thông tin công ty', // optional
    },
    {
      id: 3,
      label: 'Thanh toán',
      description: 'Hoàn tất thanh toán', // optional
    },
  ];

  constructor(
    private orderService: OrderService,
    private organizationService: OrganizationService,
    private companyService: CompanyService,
    private userService: UserService,
  ) {}

  prevStep(): void {
    if (this.currentStep > 1) {
      this.currentStep--;
    }
  }

  onSubscriptionSelected(subscription: Subscription): void {
    this.selectedSubscription = subscription;
    this.nextStep();
  }

  async confirmAction(): Promise<void> {
    if (this.currentStep === 2) {
      this.isConfirmDialogOpen = true;
      return;
    }
    if (this.currentStep === 3) {
      this.confirmPayment();
    }
  }

  async confirmCreateOrder(): Promise<void> {
    this.isConfirmDialogOpen = false;
    this.isLoading = true;

    const orderRequest = {
      subscriptionIDs: [this.selectedSubscription!.id as Guid],
      companyId: this.selectedCompany!.id as Guid,
    };

    this.orderService.createOrder(orderRequest).subscribe({
      next: (res) => {
        if (res.data && res.data.id) {
          this.loadOrderById(res.data.id.toString());
        } else {
          console.error('⚠️ ID đơn hàng không hợp lệ!', res.data);
        }
        this.isLoading = false;
      },
      error: (err) => {
        console.error('❌ Lỗi API:', err);
        this.isLoading = false;
      },
    });
  }

  async loadOrderById(orderId: string): Promise<void> {
    this.isLoading = true;

    this.orderService.getOrderById(orderId).subscribe({
      next: (res) => {
        if (res.success && res.data) {
          this.createdOrder = res.data;

          if (res.data.subscriptions && res.data.subscriptions.length > 0) {
            this.createdOrder.subscriptions = res.data.subscriptions;
          } else {
            this.createdOrder.subscriptions = [];
          }

          // ✅ Lấy thông tin tổ chức
          if (res.data.organizationId) {
            this.organizationService.getOrganization(Guid.parse(res.data.organizationId)).subscribe((orgRes) => {
              this.selectedOrganization = orgRes.success
                ? orgRes.data
                : ({ organizationName: 'Chưa cập nhật' } as Organization);
            });
          }

          // ✅ Lấy thông tin công ty
          if (res.data.companyId) {
            this.companyService.getCompanyById(Guid.parse(res.data.companyId)).subscribe((compRes) => {
              this.selectedCompany = compRes.success ? compRes.data : ({ companyName: 'Chưa cập nhật' } as Company);
            });
          }

          // ✅ Lấy tên người đặt hàng
          if (res.data.userId) {
            this.userService.getUserById(res.data.userId.toString()).subscribe((userRes) => {
              this.userName = userRes.success ? userRes.data.personName : 'Chưa cập nhật';
            });
          }

          this.currentStep = 3;
        } else {
          console.error('❌ Không tìm thấy đơn hàng.');
        }
        this.isLoading = false;
      },
      error: (err) => {
        console.error('❌ Lỗi khi lấy đơn hàng:', err);
        this.isLoading = false;
      },
    });
  }

  confirmPayment(): void {
    if (!this.paymentComponent) {
      console.error('❌ PaymentComponent chưa được khởi tạo!');
      return;
    }
    this.paymentComponent.confirmPayment();
  }

  canProceed(): boolean {
    if (this.currentStep === 1) {
      return !!this.selectedSubscription;
    }
    if (this.currentStep === 2) {
      return !!this.selectedOrganization && !!this.selectedCompany;
    }
    if (this.currentStep === 3) {
      return !!this.selectedPaymentMethod;
    }
    return false;
  }

  closeConfirmDialog(): void {
    this.isConfirmDialogOpen = false;
  }

  calculateProgressLineWidth(): number {
    return ((this.currentStep - 1) / (this.steps.length - 1)) * 100;
  }

  onPaymentCompleted(paymentUrl: string): void {
    window.location.href = paymentUrl;
  }

  nextStep(): void {
    if (this.currentStep < this.steps.length) {
      this.currentStep++;
    }
  }
  onOrganizationSelected(org: Organization | null): void {
    this.selectedOrganization = org;
  }

  onCompanySelected(company: Company | null): void {
    this.selectedCompany = company;
  }

  handleConfirmDialogClosed(confirmed: boolean): void {
    if (confirmed) {
      this.confirmCreateOrder();
    }
    this.isConfirmDialogOpen = false;
  }
}
