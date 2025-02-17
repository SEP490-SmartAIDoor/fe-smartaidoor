import { Component, OnInit, ViewChild } from '@angular/core';
import { Subscription } from 'src/app/core/models/subscription.model';
import { Organization } from 'src/app/core/models/organization.model';
import { Company } from 'src/app/core/models/company.model';
import { Order } from 'src/app/core/models/order.model';
import { PricingPlan } from 'src/app/core/models/pricing-plan.model';
import { ActivatedRoute, Router } from '@angular/router';
import { PaymentComponent } from './components/payment/payment.component';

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
    { id: 2, label: 'Chọn Organization' },
    { id: 3, label: 'Chọn Company' },
    { id: 4, label: 'Xác nhận & Tạo Order' },
    { id: 5, label: 'Thanh toán' },
  ];

  constructor(private route: ActivatedRoute, private router: Router) {}

  ngOnInit(): void {
    console.log('OrderStepperComponent Loaded');
    console.log('Current URL:', this.router.url);

    this.route.queryParams.subscribe((params) => {
      if (params['subscriptionId']) {
        this.selectedSubscription = { id: params['subscriptionId'] } as Subscription;
        this.currentStep = 2; // ✅ Chuyển ngay sang bước 2 nếu có Subscription
      }
    });
  }

  prevStep(): void {
    if (this.currentStep > 1) {
      this.currentStep--;
    }
  }

  onSubscriptionSelected(plan: PricingPlan): void {
    console.log('✅ Received PricingPlan:', plan);
    const convertedSubscription: Subscription = {
      id: plan.id as any,
      subscriptionName: plan.tier,
      subscriptionDescription: plan.description,
      deviceCount: 1,
      basePrice: parseFloat(plan.price.replace(/[^\d.]/g, '')),
      minEmployees: 1,
      maxEmployees: 100,
      durationMonths: parseInt(plan.period.replace(/\D/g, ''), 10),
      packageType: '',
      subscriptionType: '',
      description: plan.description,
      code: plan.buttonText,
      isDeleted: false,
    };

    console.log('✅ Converted Subscription:', convertedSubscription);
    this.selectedSubscription = convertedSubscription;
    this.nextStep(); // ✅ Đảm bảo bước tiếp theo được gọi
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
    window.location.href = paymentUrl; // ✅ Chuyển hướng đến cổng thanh toán
  }

  confirmPayment(): void {
    if (!this.paymentComponent) {
      console.error('❌ PaymentComponent chưa được khởi tạo!');
      return;
    }
    this.paymentComponent.confirmPayment(); // ✅ Gọi phương thức từ PaymentComponent
  }
  canProceed(): boolean {
    if (this.currentStep === 1) {
      return this.selectedSubscription !== null;
    } else if (this.currentStep === 2) {
      return this.selectedOrganization !== null;
    } else if (this.currentStep === 3) {
      return this.selectedCompany !== null;
    } else if (this.currentStep === 4) {
      return this.createdOrder !== null;
    }
    return true;
  }
  nextStep(): void {
    if (this.canProceed()) {
      this.currentStep++;
    }
  }
}
