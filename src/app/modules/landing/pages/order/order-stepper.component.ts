import { Component, ViewChild } from '@angular/core';
import { Subscription } from 'src/app/core/models/subscription.model';
import { Organization } from 'src/app/core/models/organization.model';
import { Company } from 'src/app/core/models/company.model';
import { Order } from 'src/app/core/models/order.model';
import { Router } from '@angular/router';
import { PaymentComponent } from './components/payment/payment.component';
import { OrderService } from 'src/app/core/services/order.service';
import { OrganizationService } from 'src/app/core/services/organization.service';
import { CompanyService } from 'src/app/core/services/company.service';
import { UserService } from 'src/app/core/services/user.service';
import { Guid } from 'guid-typescript';
import { SubscriptionService } from 'src/app/core/services/subscription.service';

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
  userName: string | null = null; // ✅ Thêm để lưu tên người đặt hàng
  selectedPaymentMethod: 'MOMO' | 'VNPAY' | null = null;
  isConfirmDialogOpen = false;
  isLoading = false;

  @ViewChild(PaymentComponent) paymentComponent!: PaymentComponent;

  steps = [
    { id: 1, label: 'Chọn Subscription' },
    { id: 2, label: 'Thông Tin Cần Thiết' },
    { id: 3, label: 'Thanh toán' },
  ];

  constructor(
    private router: Router,
    private orderService: OrderService,
    private organizationService: OrganizationService,
    private companyService: CompanyService,
    private userService: UserService,
    private subscriptionService: SubscriptionService,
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

  // async loadOrderById(orderId: string): Promise<void> {
  //   this.isLoading = true;
  //   console.log(`🔍 Đang tải đơn hàng với ID: ${orderId}`);

  //   this.orderService.getOrderById(orderId).subscribe({
  //     next: (res) => {
  //       console.log('🚀 API trả về đơn hàng:', res);

  //       if (res.success && res.data) {
  //         this.createdOrder = res.data;
  //         console.log('✅ Đơn hàng đã tạo:', this.createdOrder);

  //         if (res.data.subscriptionIds && res.data.subscriptionIds.length > 0) {
  //           console.log('📦 Đang lấy danh sách Subscription:', res.data.subscriptionIds);

  //           // Chuyển đổi `Guid[]` thành `string[]`
  //           const subscriptionIdStrings: string[] = res.data.subscriptionIds.map((id) => id.toString());

  //           // Gọi hàm để lấy danh sách Subscription
  //           this.fetchSubscriptions(subscriptionIdStrings);
  //         } else {
  //           this.createdOrder.subscriptions = [];
  //           console.log('⚠️ Không có Subscription nào.');
  //         }

  //         // ✅ Lấy thông tin tổ chức
  //         if (res.data.organizationId) {
  //           console.log(`🏢 Đang lấy thông tin tổ chức với ID: ${res.data.organizationId}`);
  //           this.organizationService.getOrganization(Guid.parse(res.data.organizationId)).subscribe((orgRes) => {
  //             console.log('🏢 Tổ chức từ API:', orgRes);
  //             this.selectedOrganization = orgRes.success
  //               ? orgRes.data
  //               : ({ organizationName: 'Chưa cập nhật' } as Organization);
  //           });
  //         }

  //         // ✅ Lấy thông tin công ty
  //         if (res.data.companyId) {
  //           console.log(`🏢 Đang lấy thông tin công ty với ID: ${res.data.companyId}`);
  //           this.companyService.getCompanyById(Guid.parse(res.data.companyId)).subscribe((compRes) => {
  //             console.log('🏢 Công ty từ API:', compRes);
  //             this.selectedCompany = compRes.success ? compRes.data : ({ companyName: 'Chưa cập nhật' } as Company);
  //           });
  //         }

  //         // ✅ Lấy tên người đặt hàng
  //         if (res.data.userId) {
  //           console.log(`👤 Đang lấy thông tin người dùng với ID: ${res.data.userId}`);
  //           this.userService.getUserById(res.data.userId.toString()).subscribe((userRes) => {
  //             console.log('👤 Người đặt hàng từ API:', userRes);
  //             this.userName = userRes.success ? userRes.data.personName : 'Chưa cập nhật';
  //           });
  //         }

  //         this.currentStep = 3;
  //       } else {
  //         console.error('❌ Không tìm thấy đơn hàng.');
  //       }
  //       this.isLoading = false;
  //     },
  //     error: (err) => {
  //       console.error('❌ Lỗi khi lấy đơn hàng:', err);
  //       this.isLoading = false;
  //     },
  //   });
  // }
  async loadOrderById(orderId: string): Promise<void> {
    this.isLoading = true;
    console.log(`🔍 Đang tải đơn hàng với ID: ${orderId}`);

    this.orderService.getOrderById(orderId).subscribe({
      next: (res) => {
        console.log('🚀 API trả về đơn hàng:', res);

        if (res.success && res.data) {
          this.createdOrder = res.data;
          console.log('✅ Đơn hàng đã tạo:', this.createdOrder);

          // ✅ Không cần gọi API riêng lẻ, lấy Subscription từ API trả về
          if (res.data.subscriptions && res.data.subscriptions.length > 0) {
            console.log('📦 Đã lấy Subscription trực tiếp từ API:', res.data.subscriptions);
            this.createdOrder.subscriptions = res.data.subscriptions;
          } else {
            this.createdOrder.subscriptions = [];
            console.log('⚠️ Không có Subscription nào.');
          }

          // ✅ Lấy thông tin tổ chức
          if (res.data.organizationId) {
            console.log(`🏢 Đang lấy thông tin tổ chức với ID: ${res.data.organizationId}`);
            this.organizationService.getOrganization(Guid.parse(res.data.organizationId)).subscribe((orgRes) => {
              console.log('🏢 Tổ chức từ API:', orgRes);
              this.selectedOrganization = orgRes.success
                ? orgRes.data
                : ({ organizationName: 'Chưa cập nhật' } as Organization);
            });
          }

          // ✅ Lấy thông tin công ty
          if (res.data.companyId) {
            console.log(`🏢 Đang lấy thông tin công ty với ID: ${res.data.companyId}`);
            this.companyService.getCompanyById(Guid.parse(res.data.companyId)).subscribe((compRes) => {
              console.log('🏢 Công ty từ API:', compRes);
              this.selectedCompany = compRes.success ? compRes.data : ({ companyName: 'Chưa cập nhật' } as Company);
            });
          }

          // ✅ Lấy tên người đặt hàng
          if (res.data.userId) {
            console.log(`👤 Đang lấy thông tin người dùng với ID: ${res.data.userId}`);
            this.userService.getUserById(res.data.userId.toString()).subscribe((userRes) => {
              console.log('👤 Người đặt hàng từ API:', userRes);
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

  private fetchSubscriptions(subscriptionIds: string[]): void {
    console.log(`📦 Đang lấy chi tiết Subscription với IDs:`, subscriptionIds);

    this.createdOrder!.subscriptions = []; // Khởi tạo danh sách subscriptions

    subscriptionIds.forEach((id) => {
      this.subscriptionService.getSubscriptionById(id).subscribe({
        next: (subRes) => {
          console.log(`✅ Subscription từ API (ID: ${id}):`, subRes);
          if (subRes.success && subRes.data) {
            this.createdOrder!.subscriptions = [...this.createdOrder!.subscriptions!, subRes.data];
          }
        },
        error: (err) => {
          console.error(`❌ Lỗi khi lấy Subscription với ID: ${id}`, err);
        },
      });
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
}
