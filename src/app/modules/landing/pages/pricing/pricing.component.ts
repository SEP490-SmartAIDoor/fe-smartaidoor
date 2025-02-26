import { ChangeDetectionStrategy, ChangeDetectorRef, Component, EventEmitter, OnInit, Output } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { finalize } from 'rxjs';
import { PricingPlan, PricingTableData } from 'src/app/core/models/pricing-plan.model';
import { Subscription } from 'src/app/core/models/subscription.model';
import { SubscriptionService } from 'src/app/core/services/subscription.service';

@Component({
  selector: 'app-pricing',
  templateUrl: './pricing.component.html',
  styleUrl: './pricing.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush, // 🚀 OnPush giúp tối ưu performance, nhưng cần detectChanges đúng cách
})
export class PricingComponent implements OnInit {
  @Output() subscriptionSelected = new EventEmitter<PricingPlan>();

  pricing = {
    subtitle: 'Giá gói dịch vụ',
    title: 'Chọn phương án phù hợp với bạn',
    description: 'Hãy chọn một loại dịch vụ phù hợp với công ty của bạn, chúng tôi sẽ liên hệ bạn ngay sau khi mua gói',
  };

  plans: PricingPlan[] = [];
  tableData: PricingTableData[] = [];
  allSubscriptions: Subscription[] = []; // ✅ Lưu danh sách đầy đủ để lọc nhanh
  protected readonly columns = ['tier', 'price', 'period', 'features'];

  isLoading = false;
  error: string | null = null;
  isYearly: boolean = false;
  companyId: string | null = null;
  organizationId: string | null = null;

  constructor(
    private subscriptionService: SubscriptionService,
    private cdr: ChangeDetectorRef,
    private router: Router,
    private route: ActivatedRoute,
  ) {}

  ngOnInit(): void {
    this.route.queryParams.subscribe((params) => {
      this.companyId = params['companyId'] || null;
      this.organizationId = params['organizationId'] || null;
    });
    this.loadSubscriptions();
  }

  /**
   * ✅ Load toàn bộ subscriptions từ API
   */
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
          // ✅ Lưu tất cả subscriptions để toggle nhanh
          this.allSubscriptions = subscriptions.filter((sub) => sub.subscriptionType === null);

          // ✅ Áp dụng bộ lọc theo trạng thái toggle ngay khi dữ liệu load xong
          this.filterSubscriptions();

          this.cdr.detectChanges();
        },
        error: (error) => {
          console.error('❌ Lỗi tải danh sách gói đăng ký:', error);
          this.error = 'Không thể tải danh sách gói đăng ký. Vui lòng thử lại sau.';
          this.plans = [];
          this.tableData = [];
          this.cdr.detectChanges();
        },
      });
  }

  toggleDuration(): void {
    this.isYearly = !this.isYearly; // ✅ Cập nhật toggle ngay lập tức
    this.cdr.detectChanges(); // ✅ Đảm bảo UI đổi ngay lập tức

    // 🚀 Chờ 200ms rồi mới load dữ liệu để tạo hiệu ứng tự nhiên
    setTimeout(() => {
      this.filterSubscriptions();
    }, 200);
  }

  /**
   * ✅ Lọc danh sách gói theo toggle (1 tháng hoặc 12 tháng)
   */
  /**
   * ✅ Lọc danh sách gói theo toggle (1 tháng hoặc 12 tháng)
   */
  private filterSubscriptions(): void {
    const filteredSubscriptions = this.allSubscriptions.filter(
      (sub) => sub.durationMonths === (this.isYearly ? 12 : 1),
    );

    this.plans = this.subscriptionService.mapToPricingPlans(filteredSubscriptions, this.companyId, this.organizationId);
    this.tableData = this.subscriptionService.mapToPricingTableData(filteredSubscriptions);

    this.cdr.detectChanges(); // ✅ Đảm bảo UI cập nhật ngay lập tức
  }

  /**
   * ✅ Điều hướng đến trang đặt hàng với trạng thái gói đã chọn
   */
  navigateToOrderStepper(plan: PricingPlan): void {
    this.router.navigate(['/landing/order-stepper'], {
      queryParams: {
        subscriptionId: plan.id,
        isYearly: this.isYearly ? 'true' : 'false',
        companyId: plan.companyId,
        organizationId: plan.organizationId,
      },
    });
  }

  handleKeydown(event: KeyboardEvent, plan: PricingPlan): void {
    if (event.key === 'Enter' || event.key === ' ') {
      this.navigateToOrderStepper(plan);
    }
  }
}
