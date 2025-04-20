import { ChangeDetectionStrategy, ChangeDetectorRef, Component, EventEmitter, OnInit, Output } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { finalize } from 'rxjs';
import { FeaturePricing, FeatureType } from 'src/app/core/models/feature-pricing.model';
import { PricingPlan, PricingTableData } from 'src/app/core/models/pricing-plan.model';
import { Subscription } from 'src/app/core/models/subscription.model';
import { FeaturePricingService } from 'src/app/core/services/feature-pricing.service';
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
    subtitle: 'Giá gói dịch vụ',
    title: 'Chọn phương án phù hợp với bạn',
    description: 'Hãy chọn một loại dịch vụ phù hợp với công ty của bạn, chúng tôi sẽ liên hệ bạn ngay sau khi mua gói',
  };

  comparisonFeatures = [
    { name: 'Thiết bị', key: 'devices', type: 'number' },
    { name: 'Cloud AI Training', key: 'cloudAi', type: 'boolean' },
    { name: 'SL Nhân viên', key: 'employees', type: 'number' },
  ];

  faqItems = [
    {
      question: 'Tôi có thể làm gì với dịch vụ này?',
      answer:
        'Sau khi mua gói dịch vụ, chúng tôi có thể tích hợp AI nhận diện khuôn mặt vô văn phòng của công ty của bạn bằng cách gắn thiết bị và cánh cửa mà bạn đang có',
      isOpen: true,
    },
    {
      question: 'Tôi có thể tạm dừng gói dịch vụ đã mua không?',
      answer: 'Không thể tạm dừng gói dịch vụ đã mua, bạn chỉ có thể chờ đến khi hết hạn gói dịch vụ.',
      isOpen: false,
    },
    {
      question: 'Các thiết bị của tôi bị hỏng, làm thế nào để liên hệ hỗ trợ dịch vụ?',
      answer:
        'Miễn là trước 7 ngày còn bảo hành, bạn có thể liên hệ với chúng tôi để được hỗ trợ thay thế thiết bị mới.',
      isOpen: false,
    },
    {
      question: 'Thiết bị của tôi có bảo hành sau khi mua gói không?',
      answer: 'Thiết bị của bạn sẽ được bảo hành trong vòng 7 ngày kể từ ngày mua gói dịch vụ, không tính gói làm mới.',
      isOpen: false,
    },
    {
      question: 'Tại sao gói dịch vụ lần đầu mua với giá tiền cao?',
      answer:
        'Bởi vì bạn sẽ bàn giao thiết bị và không trả lại, do đó số tiền cao là do bạn sẽ trả thiết bị đó. Số tiền dịch vụ thanh toán hàng tháng sẽ trừ đi số tiền thiết bị nếu bạn làm mới dịch vụ.',
      isOpen: false,
    },
  ];

  plans: PricingPlan[] = [];
  tableData: PricingTableData[] = [];
  allSubscriptions: Subscription[] = [];
  featurePricings: FeaturePricing[] = [];
  protected readonly columns = ['tên gói', 'giá', 'hạn', 'dịch vụ'];

  isLoading = false;
  error: string | null = null;
  isYearly: boolean = false;
  companyId: string | null = null;
  organizationId: string | null = null;

  constructor(
    private subscriptionService: SubscriptionService,
    private featurePricingService: FeaturePricingService,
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
    this.loadFeaturePricings();
  }
  // Hàm ánh xạ featureType sang tiếng Việt
  getFeatureTypeLabel(featureType: FeatureType): string {
    switch (featureType) {
      case FeatureType.Employee:
        return 'Nhân viên';
      case FeatureType.Device:
        return 'Thiết bị';
      case FeatureType.Cloud:
        return 'Lưu trữ đám mây';
      case FeatureType.MobileMaintenance:
        return 'Bảo trì di động';
      default:
        return featureType;
    }
  }

  // Hàm xác định hậu tố giá
  getPriceSuffix(featureType: FeatureType): string {
    switch (featureType) {
      case FeatureType.Employee:
        return '/người';
      case FeatureType.Device:
        return '/thiết bị';
      case FeatureType.Cloud:
      case FeatureType.MobileMaintenance:
        return '/tháng';
      default:
        return '';
    }
  }

  formatPrice(price: number): string {
    return price.toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  }

  toggleFaq(faq: any): void {
    faq.isOpen = !faq.isOpen;
  }
  private loadFeaturePricings(): void {
    this.isLoading = true;
    this.error = null;
    this.cdr.markForCheck();

    this.featurePricingService
      .getAll()
      .pipe(
        finalize(() => {
          this.isLoading = false;
          this.cdr.markForCheck();
        }),
      )
      .subscribe({
        next: (response) => {
          if (response.success) {
            this.featurePricings = response.data;
          } else {
            this.error = response.message || 'Không thể tải bảng giá tính năng.';
          }
          this.cdr.detectChanges();
        },
        error: (error) => {
          console.error('Lỗi tải bảng giá tính năng:', error);
          this.error = 'Không thể tải bảng giá tính năng. Vui lòng thử lại sau.';
          this.featurePricings = [];
          this.cdr.detectChanges();
        },
      });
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
          this.allSubscriptions = subscriptions.filter((sub) => sub.subscriptionType === null);

          this.filterSubscriptions();

          // Sort the first 3 packages manually in the order you want
          this.sortFirstThreePackages();

          this.sortPlans();

          this.cdr.detectChanges();
        },
        error: (error) => {
          console.error('Lỗi tải danh sách gói đăng ký:', error);
          this.error = 'Không thể tải danh sách gói đăng ký. Vui lòng thử lại sau.';
          this.plans = [];
          this.tableData = [];
          this.cdr.detectChanges();
        },
      });
  }

  private sortFirstThreePackages(): void {
    // Ensure the first 3 packages are in the desired order (from left to right)
    const desiredOrder = ['Gói cơ bản', 'Gói tiêu chuẩn', 'Gói nâng cao'];

    this.plans = this.plans.sort((a, b) => {
      return desiredOrder.indexOf(a.tier) - desiredOrder.indexOf(b.tier);
    });
  }

  toggleDuration(): void {
    this.isYearly = !this.isYearly;
    this.cdr.detectChanges();

    setTimeout(() => {
      this.filterSubscriptions();
    }, 200);
  }

  navigateToOrderStepper(plan: PricingPlan): void {
    this.router.navigate(['/landing/order'], {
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

  private filterSubscriptions(): void {
    // Lọc các gói theo chu kỳ thanh toán
    const filteredSubscriptions = this.allSubscriptions.filter(
      (sub) => sub.durationMonths === (this.isYearly ? 12 : 1),
    );

    // Áp dụng cho cả plans và tableData
    this.plans = this.subscriptionService.mapToPricingPlans(filteredSubscriptions, this.companyId, this.organizationId);
    this.tableData = this.subscriptionService.mapToPricingTableData(filteredSubscriptions); // Cập nhật bảng so sánh

    this.cdr.detectChanges();
  }

  private sortPlans(): void {
    // Nếu bạn có các gói được sắp xếp theo mức độ ưu tiên, bạn có thể sắp xếp như thế này:
    this.plans.sort((a, b) => (a.orderPriority ?? 0) - (b.orderPriority ?? 0));

    // Hoặc nếu bạn muốn sắp xếp một cách đặc biệt dựa vào thuộc tính khác:
    // Ví dụ, sắp xếp theo tên của gói (từ A đến Z)
    // this.plans.sort((a, b) => a.tier.localeCompare(b.tier));

    // Nếu bạn vẫn muốn ưu tiên một gói phổ biến ở giữa, bạn có thể làm như sau:
    const popularPlan = this.plans.find((plan) => plan.isPopular); // Tìm gói phổ biến
    if (popularPlan) {
      const index = this.plans.indexOf(popularPlan); // Lấy chỉ số của gói phổ biến
      this.plans.splice(index, 1); // Xóa gói phổ biến khỏi mảng
      const middleIndex = Math.floor(this.plans.length / 2); // Xác định vị trí giữa mảng
      this.plans.splice(middleIndex, 0, popularPlan); // Chèn gói phổ biến vào giữa
    }
  }
}
