import { Component, EventEmitter, OnInit, Output } from '@angular/core';
import { SubscriptionService } from 'src/app/core/services/subscription.service';
import { Subscription } from 'src/app/core/models/subscription.model';
import { PricingPlan } from 'src/app/core/models/pricing-plan.model';

@Component({
  selector: 'app-select-subscription',
  templateUrl: './select-subscription.component.html',
})
export class SelectSubscriptionComponent implements OnInit {
  @Output() subscriptionSelected = new EventEmitter<Subscription>();

  subscriptions: Subscription[] = [];
  selectedSubscription: Subscription | null = null;

  constructor(private subscriptionService: SubscriptionService) {}

  ngOnInit(): void {
    this.loadSubscriptions();
  }

  loadSubscriptions(): void {
    this.subscriptionService.getSubscriptions().subscribe({
      next: (subscriptions) => {
        this.subscriptions = subscriptions;
      },
      error: (err) => console.error('Lỗi khi tải subscriptions:', err),
    });
  }

  /**
   * Nhận dữ liệu từ PricingComponent và chuyển thành Subscription
   */
  onSubscriptionSelected(plan: PricingPlan): void {
    console.log('PricingPlan nhận được:', plan);

    const mappedSubscription: Subscription = {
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

    this.selectSubscription(mappedSubscription);
  }

  selectSubscription(subscription: Subscription): void {
    this.selectedSubscription = subscription;
    this.subscriptionSelected.emit(subscription);
  }

  nextStep(): void {
    if (this.selectedSubscription) {
      this.subscriptionSelected.emit(this.selectedSubscription);
    }
  }
}
