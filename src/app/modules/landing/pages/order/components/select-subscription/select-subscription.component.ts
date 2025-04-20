import { Component, EventEmitter, Input, OnInit, Output } from '@angular/core';
import { Subscription } from 'src/app/core/models/subscription.model';
import { SubscriptionService } from 'src/app/core/services/subscription.service';
import { FeaturePricingService } from 'src/app/core/services/feature-pricing.service';
import { FeaturePricing, FeatureType } from 'src/app/core/models/feature-pricing.model';
import { finalize } from 'rxjs';

@Component({
  selector: 'app-select-subscription',
  templateUrl: './select-subscription.component.html',
})
export class SelectSubscriptionComponent implements OnInit {
  @Input() parentSubscription: Subscription | null = null;
  @Output() subscriptionSelected = new EventEmitter<Subscription[]>();

  packageTypes: { value: string; label: string }[] = [
    { value: 'BASIC', label: 'Cơ Bản' },
    { value: 'STANDARD', label: 'Tiêu Chuẩn' },
    { value: 'PREMIUM', label: 'Cao Cấp' },
  ];
  selectedPackageType: string = 'BASIC';

  childSubscriptions: Subscription[] = [];
  displayedChildSubscriptions: Subscription[] = [];
  selectedChildren: Subscription[] = [];

  featurePricings: FeaturePricing[] = []; // Thêm biến để lưu featurePricings

  itemsPerPage: number = 6;
  currentPage: number = 1;
  totalPages: number = 1;

  searchTerm: string = '';

  constructor(
    private subscriptionService: SubscriptionService,
    private featurePricingService: FeaturePricingService, // Thêm FeaturePricingService
  ) {}

  ngOnInit(): void {
    this.loadSubscriptions();
    this.loadFeaturePricings(); // Tải featurePricings
  }

  // Định dạng giá tiền theo định dạng Việt Nam
  formatPrice(price: number | undefined): string {
    if (!price) return '0 đ';
    return new Intl.NumberFormat('vi-VN', {
      style: 'currency',
      currency: 'VND',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    })
      .format(price)
      .replace('₫', ' đ'); // Thay thế ₫ thành "đ"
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

  private loadSubscriptions(): void {
    this.subscriptionService.getSubscriptions().subscribe((subs) => {
      this.childSubscriptions = subs.filter((sub) => sub.subscriptionType !== null);
      this.updateDisplayedChildSubscriptions();
    });
  }

  private loadFeaturePricings(): void {
    this.featurePricingService
      .getAll()
      .pipe(
        finalize(() => {
          // Có thể thêm trạng thái loading nếu cần
        }),
      )
      .subscribe({
        next: (response) => {
          if (response.success) {
            this.featurePricings = response.data;
          } else {
            console.error('Không thể tải bảng giá tính năng:', response.message);
          }
        },
        error: (error) => {
          console.error('Lỗi tải bảng giá tính năng:', error);
        },
      });
  }

  updateDisplayedChildSubscriptions(): void {
    let filtered = this.childSubscriptions.filter((sub) => sub.packageType === this.selectedPackageType);

    if (this.searchTerm) {
      const search = this.searchTerm.toLowerCase();
      filtered = filtered.filter(
        (sub) =>
          (sub.subscriptionName && sub.subscriptionName.toLowerCase().includes(search)) ||
          (sub.description && sub.description.toLowerCase().includes(search)),
      );
    }

    this.totalPages = Math.ceil(filtered.length / this.itemsPerPage);

    const startIndex = (this.currentPage - 1) * this.itemsPerPage;
    this.displayedChildSubscriptions = filtered.slice(startIndex, startIndex + this.itemsPerPage);
  }

  filterChildSubscriptions(): void {
    this.currentPage = 1;
    this.updateDisplayedChildSubscriptions();
  }

  clearFilters(): void {
    this.searchTerm = '';
    this.updateDisplayedChildSubscriptions();
  }

  toggleChildSubscription(child: Subscription): void {
    const index = this.selectedChildren.findIndex((sub) => sub.id === child.id);
    if (index > -1) {
      this.selectedChildren.splice(index, 1);
    } else {
      this.selectedChildren.push(child);
    }
    if (this.parentSubscription) {
      this.subscriptionSelected.emit([this.parentSubscription, ...this.selectedChildren]);
    } else {
      this.subscriptionSelected.emit([...this.selectedChildren]);
    }
  }

  isSelectedChild(child: Subscription): boolean {
    return this.selectedChildren.findIndex((sub) => sub.id === child.id) > -1;
  }

  hasFeatures(subscription: Subscription): boolean {
    return (
      subscription.features !== undefined && Array.isArray(subscription.features) && subscription.features.length > 0
    );
  }

  getFeatures(subscription: Subscription): any[] {
    return subscription.features || [];
  }

  getFeatureCount(subscription: Subscription): number {
    return subscription.features ? subscription.features.length : 0;
  }

  changePage(page: number): void {
    if (page >= 1 && page <= this.totalPages) {
      this.currentPage = page;
      this.updateDisplayedChildSubscriptions();
    }
  }

  getPageNumbers(): number[] {
    const pages: number[] = [];
    const maxVisiblePages = 5;

    if (this.totalPages <= maxVisiblePages) {
      for (let i = 1; i <= this.totalPages; i++) {
        pages.push(i);
      }
    } else {
      let startPage = Math.max(1, this.currentPage - Math.floor(maxVisiblePages / 2));
      const endPage = Math.min(this.totalPages, startPage + maxVisiblePages - 1);

      if (endPage - startPage + 1 < maxVisiblePages) {
        startPage = Math.max(1, endPage - maxVisiblePages + 1);
      }

      for (let i = startPage; i <= endPage; i++) {
        pages.push(i);
      }
    }

    return pages;
  }
}
