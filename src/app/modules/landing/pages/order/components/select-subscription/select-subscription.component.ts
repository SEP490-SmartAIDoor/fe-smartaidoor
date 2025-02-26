import { Component, EventEmitter, Input, OnInit, Output } from '@angular/core';
import { Subscription } from 'src/app/core/models/subscription.model';
import { SubscriptionService } from 'src/app/core/services/subscription.service';

@Component({
  selector: 'app-select-subscription',
  templateUrl: './select-subscription.component.html',
})
export class SelectSubscriptionComponent implements OnInit {
  @Input() parentSubscription: Subscription | null = null;
  @Output() subscriptionSelected = new EventEmitter<Subscription[]>();

  packageTypes: string[] = ['BASIC', 'STANDARD', 'PREMIUM'];
  selectedPackageType: string = 'BASIC';

  childSubscriptions: Subscription[] = [];
  displayedChildSubscriptions: Subscription[] = [];
  selectedChildren: Subscription[] = [];

  itemsPerPage: number = 6;
  currentPage: number = 1;
  totalPages: number = 1;

  searchTerm: string = '';

  constructor(private subscriptionService: SubscriptionService) {}

  ngOnInit(): void {
    this.loadSubscriptions();
  }

  private loadSubscriptions(): void {
    this.subscriptionService.getSubscriptions().subscribe((subs) => {
      this.childSubscriptions = subs.filter((sub) => sub.subscriptionType !== null);
      this.updateDisplayedChildSubscriptions();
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
    // Emit luôn danh sách gói đã chọn gồm gói cha và các gói con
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
      Object.prototype.hasOwnProperty.call(subscription, 'features') &&
      Array.isArray(subscription.features) &&
      subscription.features.length > 0
    );
  }

  getFeatures(subscription: Subscription): string[] {
    // Safely access features if they exist
    return Object.prototype.hasOwnProperty.call(subscription, 'features') ? subscription.features || [] : [];
  }

  getFeatureCount(subscription: Subscription): number {
    return this.getFeatures(subscription).length;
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
      // Show all pages if there are few
      for (let i = 1; i <= this.totalPages; i++) {
        pages.push(i);
      }
    } else {
      // Show a subset of pages with current page in the middle
      let startPage = Math.max(1, this.currentPage - Math.floor(maxVisiblePages / 2));
      const endPage = Math.min(this.totalPages, startPage + maxVisiblePages - 1);

      // Adjust if we're near the end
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
