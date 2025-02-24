import { Component, EventEmitter, Input, OnInit, Output } from '@angular/core';
import { SubscriptionService } from 'src/app/core/services/subscription.service';
import { Subscription } from 'src/app/core/models/subscription.model';
import { ActivatedRoute } from '@angular/router';
import { Guid } from 'guid-typescript';

@Component({
  selector: 'app-select-subscription',
  templateUrl: './select-subscription.component.html',
})
export class SelectSubscriptionComponent implements OnInit {
  @Input() selectedPackageType: string | null = null;
  @Output() subscriptionSelected = new EventEmitter<Subscription>();

  subscriptions: Subscription[] = [];
  displayedPlans: Subscription[] = [];
  packageTypes: string[] = ['Basic', 'Standard', 'Premium'];
  isYearly: boolean = false;

  errorMsg: string | null = null;
  isLoading: boolean = false;

  selectedSubscription!: Guid;

  featureList: { label: string; key: keyof Subscription }[] = [
    { label: 'Số lượng thiết bị', key: 'deviceCount' },
    { label: 'Số nhân viên tối đa', key: 'maxEmployees' },
  ];

  constructor(private subscriptionService: SubscriptionService, private route: ActivatedRoute) {}

  ngOnInit(): void {
    this.fetchSubscriptions();

    // const subId = this.route.snapshot.queryParams['subscriptionId'];
    // if (subId) {
    //   this.selectedSubscription = subId;

    //   this.subscriptionService.getSubscriptionById(this.selectedSubscription).subscribe({
    //     next: (response) => {
    //       this.subscriptionSelected.emit(response.data);
    //     }
    //   });
    // }
  }

  fetchSubscriptions(): void {
    this.isLoading = true;
    this.subscriptionService.getSubscriptions().subscribe({
      next: (subs) => {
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
      this.selectedPackageType = 'Basic';
    }

    this.displayedPlans = this.subscriptions
      .filter(
        (sub) =>
          sub.packageType.toLowerCase() === this.selectedPackageType!.toLowerCase() &&
          sub.durationMonths === (this.isYearly ? 12 : 1),
      )
      .sort((a, b) => (a.subscriptionType < b.subscriptionType ? -1 : 1));
  }

  handleSelectPlan(plan: Subscription): void {
    console.log('🎯 Gói Subscription đã chọn:', plan);
    this.subscriptionSelected.emit(plan); // ✅ Gửi gói đã chọn đến OrderStepper
  }

  getPrice(plan: Subscription): number {
    return plan.basePrice;
  }

  getSubscriptionValue(plan: Subscription, key: keyof Subscription): any {
    return plan[key] ?? '-';
  }

  selectPackageType(pkg: string): void {
    this.selectedPackageType = pkg;
    this.updateDisplayedPlans();
  }
}
