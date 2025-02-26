import { Subscription } from 'src/app/core/models/subscription.model';
import { Organization } from 'src/app/core/models/organization.model';
import { Company } from 'src/app/core/models/company.model';
import { Order, OrderRequest } from 'src/app/core/models/order.model';
import { PaymentComponent } from './components/payment/payment.component';
import { OrderService } from 'src/app/core/services/order.service';
import { OrganizationService } from 'src/app/core/services/organization.service';
import { CompanyService } from 'src/app/core/services/company.service';
import { UserService } from 'src/app/core/services/user.service';
import { Guid } from 'guid-typescript';
import { Component, Input, OnInit, ViewChild } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { SubscriptionService } from 'src/app/core/services/subscription.service';

interface Step {
  id: number;
  label: string;
  description?: string;
}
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
  userName: string | null = null;
  selectedPaymentMethod: 'MOMO' | 'VNPAY' | null = null;
  isConfirmDialogOpen = false;
  isLoading = false;
  selectedPricingPlan: Subscription | null = null;
  showDialog = false;
  dialogAction: 'create-org' | 'other' = 'other';

  @ViewChild(PaymentComponent) paymentComponent!: PaymentComponent;
  @Input() selectedSubscriptions: Subscription[] = [];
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
    private route: ActivatedRoute,
    private userService: UserService,
    private subscriptionService: SubscriptionService,
    private router: Router,
  ) {}

  ngOnInit(): void {
    this.route.queryParams.subscribe((params) => {
      if (params['subscriptionId']) {
        const subscriptionId = params['subscriptionId'];

        this.subscriptionService.getSubscriptionById(subscriptionId).subscribe({
          next: (subscription) => {
            console.log('✅ Gói cha được chọn:', subscription);
            this.selectedPricingPlan = subscription.data;
          },
          error: (err) => {
            console.error('❌ Lỗi khi lấy gói cha:', err);
          },
        });
      }
    });
  }

  prevStep(): void {
    if (this.currentStep > 1) {
      this.currentStep--;
      if (this.currentStep === 1) {
        this.selectedSubscriptions = this.selectedPricingPlan ? [this.selectedPricingPlan] : [];
      }
    }
  }

  onSubscriptionSelected(subscription: Subscription): void {
    if (!this.selectedSubscriptions.some((sub) => sub.id === subscription.id)) {
      this.selectedSubscriptions.push(subscription);
    }

    console.log('✅ Danh sách Subscription:', this.selectedSubscriptions);

    // 🔍 Kiểm tra xem đã chọn Subscription mẹ hoặc con chưa
    const hasAnySubscription = this.selectedSubscriptions.length > 0;
    console.log('📌 Có Subscription mẹ hoặc con?', hasAnySubscription);

    // ✅ Nếu có Subscription, tự động chuyển sang bước 2
    if (hasAnySubscription) {
      this.nextStep();
    }
  }

  async confirmAction(): Promise<void> {
    if (this.currentStep === 1) {
      const hasAnySubscription = !!this.selectedPricingPlan || this.selectedSubscriptions.length > 0;

      if (!hasAnySubscription) {
        console.warn('⚠️ Chưa chọn Subscription, không thể chuyển bước.');
        return;
      }

      if (this.selectedSubscriptions.length === 0 && this.selectedPricingPlan) {
        this.selectedSubscriptions.push(this.selectedPricingPlan);
      }

      this.nextStep();
      return;
    }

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

    const orderRequest: OrderRequest = {
      subscriptionIDs: this.selectedSubscriptions.map((sub) => sub.id as Guid),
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

          if (res.data.organizationId) {
            this.organizationService.getOrganization(Guid.parse(res.data.organizationId)).subscribe((orgRes) => {
              this.selectedOrganization = orgRes.success
                ? orgRes.data
                : ({ organizationName: 'Chưa cập nhật' } as Organization);
            });
          }

          if (res.data.companyId) {
            this.companyService.getCompanyById(Guid.parse(res.data.companyId)).subscribe((compRes) => {
              this.selectedCompany = compRes.success ? compRes.data : ({ companyName: 'Chưa cập nhật' } as Company);
            });
          }

          if (res.data.userID) {
            this.userService.getUserById(res.data.userID.toString()).subscribe({
              next: (userRes) => {
                console.log('✅ Người đại diện:', userRes.data);
                if (this.createdOrder) {
                  this.createdOrder.user = {
                    ...userRes.data,
                    id: Guid.parse(userRes.data.id),
                  };
                }
              },
              error: (err) => {
                console.error('❌ Lỗi khi lấy thông tin người đại diện:', err);
              },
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
      return !!this.selectedPricingPlan || this.selectedSubscriptions.length > 0;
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
  onSubscriptionsSelected(selectedSubscriptions: Subscription[]): void {
    this.selectedSubscriptions = selectedSubscriptions;
  }
  showCreateOrgDialog(): void {
    this.dialogAction = 'create-org';
    this.showDialog = true;
  }

  onDialogClosed(confirmed: boolean): void {
    this.showDialog = false;

    if (confirmed && this.dialogAction === 'create-org') {
      // Navigate to organization creation page
      this.router.navigate(['/my-organization/dashboard']);
    }

    // Reset dialog action
    this.dialogAction = 'other';
  }
}
