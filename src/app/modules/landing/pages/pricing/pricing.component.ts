import { ChangeDetectionStrategy, ChangeDetectorRef, Component, EventEmitter, OnInit, Output } from '@angular/core';
import { Router } from '@angular/router';
import { finalize } from 'rxjs';
import { PricingPlan, PricingTableData } from 'src/app/core/models/pricing-plan.model';
import { SubscriptionService } from 'src/app/core/services/subscription.service';

@Component({
  selector: 'app-pricing',
  templateUrl: './pricing.component.html',
  styleUrl: './pricing.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PricingComponent implements OnInit {
  @Output() subscriptionSelected = new EventEmitter<PricingPlan>();

  pricing = {
    subtitle: 'Pricing',
    title: 'Choose the right plan for you',
    description:
      "Choose an affordable plan that's packed with the best features for engaging your audience, creating customer loyalty, and driving sales.",
  };

  plans: PricingPlan[] = [];
  tableData: PricingTableData[] = [];
  protected readonly columns = ['tier', 'price', 'period', 'features'];

  isLoading = false;
  error: string | null = null;
  selectedPackage: string | null = null;
  constructor(
    private subscriptionService: SubscriptionService,
    private cdr: ChangeDetectorRef,
    private router: Router,
  ) {}

  ngOnInit(): void {
    this.loadSubscriptions();
  }

  private loadSubscriptions(): void {
    this.isLoading = true;
    this.error = null;
    this.cdr.markForCheck();

    this.subscriptionService
      .getSubscriptions()
      .pipe(
        finalize(() => {
          this.isLoading = false;
          this.cdr.markForCheck();
        }),
      )
      .subscribe({
        next: (subscriptions) => {
          // 🔥 Chỉ lấy các gói cha (SubscriptionType === null)
          const parentSubscriptions = subscriptions.filter((sub) => sub.subscriptionType === null);

          this.plans = this.subscriptionService.mapToPricingPlans(parentSubscriptions);
          this.tableData = this.subscriptionService.mapToPricingTableData(parentSubscriptions);
          this.cdr.markForCheck();
        },
        error: (error) => {
          console.error('Lỗi tải danh sách gói đăng ký:', error);
          this.error = 'Không thể tải danh sách gói đăng ký. Vui lòng thử lại sau.';
          this.plans = [];
          this.tableData = [];
          this.cdr.markForCheck();
        },
      });
  }

  get gridContainerClasses(): string {
    const baseClasses = 'mt-16 grid items-center gap-y-8 sm:mt-20';

    // If 1 plan: center single column
    if (this.plans.length === 1) {
      return `${baseClasses} max-w-lg mx-auto`;
    }

    // If 2 plans: center two columns
    if (this.plans.length === 2) {
      return `${baseClasses} md:max-w-3xl lg:max-w-4xl grid-cols-1 lg:grid-cols-2 gap-x-8 mx-auto`;
    }

    // If 3 or more plans: default layout
    return `${baseClasses} max-w-lg grid-cols-1 md:max-w-4xl gap-y-4 sm:gap-y-0 lg:max-w-6xl lg:grid-cols-3`;
  }
  navigateToOrderStepper(plan: PricingPlan): void {
    this.selectedPackage = plan.tier; // Cập nhật gói khi nhấn "Get Started Today"
    this.router.navigate(['/landing/order-stepper'], {
      queryParams: { subscriptionId: plan.id },
    });
  }
  handleKeydown(event: KeyboardEvent, plan: PricingPlan): void {
    if (event.key === 'Enter' || event.key === ' ') {
      this.navigateToOrderStepper(plan);
    }
  }
}
