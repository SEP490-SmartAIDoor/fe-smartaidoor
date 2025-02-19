import { Component, EventEmitter, Input, OnInit, Output } from '@angular/core';
import { SubscriptionService } from 'src/app/core/services/subscription.service';
import { Subscription } from 'src/app/core/models/subscription.model';

@Component({
  selector: 'app-select-subscription',
  templateUrl: './select-subscription.component.html',
})
export class SelectSubscriptionComponent implements OnInit {
  @Input() selectedPackageType: string | null = null; // Nhận từ PricingComponent
  @Output() subscriptionSelected = new EventEmitter<Subscription>();

  subscriptions: Subscription[] = [];
  displayedPlans: Subscription[] = [];
  packageTypes: string[] = ['Basic', 'Standard', 'Premium'];
  isYearly: boolean = false;

  errorMsg: string | null = null;
  isLoading: boolean = false;

  featureList: { label: string; key: keyof Subscription }[] = [
    { label: 'Số lượng thiết bị', key: 'deviceCount' },
    { label: 'Số nhân viên tối thiểu', key: 'minEmployees' },
    { label: 'Số nhân viên tối đa', key: 'maxEmployees' },
  ];

  constructor(private subscriptionService: SubscriptionService) {}

  ngOnInit(): void {
    this.fetchSubscriptions();
  }

  fetchSubscriptions(): void {
    this.isLoading = true;
    this.subscriptionService.getSubscriptions().subscribe({
      next: (subs) => {
        // 🔥 Chỉ lấy gói con (SubscriptionType ≠ null)
        this.subscriptions = subs.filter((sub) => sub.subscriptionType !== null);
        this.updateDisplayedPlans();
        this.isLoading = false;
      },
      error: (err) => {
        console.error('Lỗi tải gói đăng ký:', err);
        this.errorMsg = 'Không thể tải dữ liệu gói đăng ký.';
        this.isLoading = false;
      },
    });
  }

  toggleDuration(): void {
    this.updateDisplayedPlans();
  }

  updateDisplayedPlans(): void {
    if (!this.selectedPackageType) {
      this.selectedPackageType = 'Basic'; // Mặc định nếu chưa có package nào được chọn
    }

    this.displayedPlans = this.subscriptions
      .filter(
        (sub) =>
          sub.packageType.toLowerCase() === this.selectedPackageType!.toLowerCase() &&
          sub.durationMonths === (this.isYearly ? 12 : 1),
      )
      .sort((a, b) => (a.subscriptionType < b.subscriptionType ? -1 : 1)); // Sắp xếp theo SubscriptionType (TIER)
  }

  handleSelectPlan(plan: Subscription): void {
    console.log('Người dùng đã chọn gói:', plan);
    this.subscriptionSelected.emit(plan);
  }

  getPrice(plan: Subscription): number {
    return plan.basePrice; // 🔥 Chỉ dùng BasePrice
  }

  getSubscriptionValue(plan: Subscription, key: keyof Subscription): any {
    return plan[key] ?? '-';
  }

  selectPackageType(pkg: string): void {
    this.selectedPackageType = pkg;
    this.updateDisplayedPlans();
  }
}
