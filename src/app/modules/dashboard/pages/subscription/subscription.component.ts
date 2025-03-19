import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { HttpClientModule } from '@angular/common/http';
import { Subscription } from 'src/app/core/models/subscription.model';
import { PackageType, SubscriptionService, SubscriptionType } from 'src/app/core/services/subscription.service';
import { toast } from 'ngx-sonner';

@Component({
  selector: 'app-subscription',
  standalone: true,
  imports: [CommonModule, FormsModule, ReactiveFormsModule, HttpClientModule],
  templateUrl: './subscription.component.html',
  styleUrl: './subscription.component.scss'
})
export class SubscriptionComponent implements OnInit {
  parentSubscriptions: Subscription[] = [];
  filteredParentSubscriptions: Subscription[] = [];
  childSubscriptionsMap: { [key: string]: Subscription[] } = {};
  searchTerm: string = '';
  selectedParents: Subscription[] = [];
  isLoading: boolean = false;
  showChildModal: boolean = false;
  showEditModal: boolean = false;
  showBatchEditModal: boolean = false;
  subscriptionForm: FormGroup;
  updateForm: FormGroup;
  batchUpdateForm: FormGroup;
  currentSubscription: Subscription | null = null;
  packageTypes = Object.values(PackageType);
  subscriptionTypes = Object.values(SubscriptionType);
  filters = {
    small: false,
    large: false
  };
  showCompanyTypeFilter: boolean = false;
  expandedCards: { [key: string]: boolean } = {};
  loadingChildren: { [key: string]: boolean } = {};
  formattedPrice = '';
  formattedBatchPrice = '';
  updateMode: 'common' | 'individual' = 'common';
  individualPrices: { [subscriptionId: string]: number } = {};
  individualDisplayPrices: { [subscriptionId: string]: string } = {};
  errorMessages: { [id: string]: string | null } = {};

  constructor(
    private subscriptionService: SubscriptionService,
    private fb: FormBuilder
  ) {
    this.subscriptionForm = this.fb.group({
      subscriptionName: ['', [Validators.required]],
      description: ['', [Validators.required]],
      deviceCount: [1, [Validators.required, Validators.min(1)]],
      basePrice: [0, [Validators.required, Validators.min(0)]],
      minEmployees: [1, [Validators.required, Validators.min(1)]],
      maxEmployees: [10, [Validators.required, Validators.min(1)]],
      packageType: ['', [Validators.required]],
      subscriptionType: ['', [Validators.required]]
    });
    this.updateForm = this.fb.group({
      basePrice: [
        5000000,
        [
          Validators.required,
          Validators.min(5000000),
          Validators.max(50000000),
        ],
      ],
    });
    this.batchUpdateForm = this.fb.group({
      basePrice: [
        5000000,
        [
          Validators.required,
          Validators.min(5000000),
          Validators.max(50000000),
        ],
      ],
    });
  }

  ngOnInit(): void {
    this.loadParentSubscriptions();
  }

  loadParentSubscriptions(): void {
    this.isLoading = true;
    this.subscriptionService.getParentSubscriptions().subscribe({
      next: (response) => {
        if (response.success) {
          this.parentSubscriptions = response.data;
          this.filteredParentSubscriptions = [...this.parentSubscriptions];
          this.isLoading = false;
        }
      },
      error: (error) => {
        console.error('Error loading parent subscriptions:', error);
        this.isLoading = false;
      }
    });
  }

  getSubscriptionsByDuration(duration: number): Subscription[] {
    return this.filteredParentSubscriptions.filter(sub => sub.durationMonths === duration);
  }

  expandCard(subscription: Subscription): void {
    const id = subscription.id?.toString() || '';

    this.expandedCards[id] = !this.expandedCards[id];

    if (!this.childSubscriptionsMap[id]) {
      this.childSubscriptionsMap[id] = [];
    }

    if (this.expandedCards[id] && this.childSubscriptionsMap[id].length === 0 && !this.loadingChildren[id]) {
      this.loadChildSubscriptions(subscription);
    }
  }

  hasChildSubscriptions(subscriptionId: string): boolean {
    return (this.childSubscriptionsMap[subscriptionId]?.length || 0) > 0;
  }

  isLoadingChildren(subscriptionId: string): boolean {
    return !!this.loadingChildren[subscriptionId];
  }

  getChildSubscriptions(subscriptionId: string): Subscription[] {
    return this.childSubscriptionsMap[subscriptionId] || [];
  }

  isCardExpanded(subscriptionId: string): boolean {
    return !!this.expandedCards[subscriptionId];
  }

  loadChildSubscriptions(subscription: Subscription): void {
    const id = subscription.id?.toString() || '';
    if (!id) return;

    if (!this.childSubscriptionsMap[id]) {
      this.childSubscriptionsMap[id] = [];
    }

    if (this.loadingChildren[id]) return;

    const originalId = id.endsWith('-12') ? id.slice(0, -3) : id;

    this.loadingChildren[id] = true;
    this.subscriptionService.getChildSubscriptions(originalId).subscribe({
      next: (response) => {
        if (response.success) {
          const children = response.data;
          this.childSubscriptionsMap[id] = children;
        } else {
          this.childSubscriptionsMap[id] = [];
        }
        this.loadingChildren[id] = false;
      },
      error: (error) => {
        console.error('Error loading child subscriptions:', error);
        this.childSubscriptionsMap[id] = [];
        this.loadingChildren[id] = false;
      }
    });
  }

  filterSubscriptions(): void {
    if (!this.searchTerm.trim() && !this.filters.small && !this.filters.large) {
      this.filteredParentSubscriptions = [...this.parentSubscriptions];
      return;
    }

    let filtered = [...this.parentSubscriptions];

    if (this.filters.small || this.filters.large) {
      filtered = filtered.filter(sub => {
        if (this.filters.small && sub.companyType?.typeName === 'SMALL') return true;
        if (this.filters.large && sub.companyType?.typeName === 'LARGE') return true;
        return false;
      });
    }

    if (this.searchTerm.trim()) {
      const term = this.searchTerm.toLowerCase().trim();
      filtered = filtered.filter(sub =>
        sub.subscriptionName.toLowerCase().includes(term) ||
        (sub.subscriptionDescription && sub.subscriptionDescription.toLowerCase().includes(term)) ||
        (sub.description && sub.description.toLowerCase().includes(term)) ||
        sub.packageType.toLowerCase().includes(term)
      );
    }

    this.filteredParentSubscriptions = filtered;
  }

  onSearchChange(event: Event): void {
    const input = event.target as HTMLInputElement;
    this.searchTerm = input.value;
    this.filterSubscriptions();
  }

  toggleCompanyTypeFilter(): void {
    this.showCompanyTypeFilter = !this.showCompanyTypeFilter;
  }

  applyFilters(): void {
    this.filterSubscriptions();
  }

  isSelected(subscription: Subscription): boolean {
    return this.selectedParents.some(s => s.id === subscription.id);
  }

  toggleSubscriptionSelection(subscription: Subscription): void {
    if (this.isSelected(subscription)) {
      this.selectedParents = this.selectedParents.filter(s => s.id !== subscription.id);
    } else {
      this.selectedParents.push(subscription);
    }
  }

  openCreateChildModal(parent: Subscription): void {
    this.currentSubscription = parent;
    this.subscriptionForm.reset({
      subscriptionName: '',
      description: '',
      deviceCount: 1,
      basePrice: 0,
      minEmployees: 1,
      maxEmployees: 10,
      packageType: parent.packageType,
      subscriptionType: ''
    });
    this.showChildModal = true;
  }

  openEditModal(subscription: Subscription): void {
    this.currentSubscription = subscription;
    this.updateForm.patchValue({
      basePrice: subscription.basePrice
    });
    this.showEditModal = true;
  }

  openBatchEditModal(): void {
    if (this.selectedParents.length === 0) return;
    this.batchUpdateForm.reset({ basePrice: 0 });
    this.updateMode = 'common';
    this.individualPrices = {};
    this.individualDisplayPrices = {};
    this.showBatchEditModal = true;
    this.selectedParents.forEach(sub => {
      const subId = sub.id?.toString();
      if (subId) {
        this.individualPrices[subId] = 5000000;
        this.individualDisplayPrices[subId] = '5.000.000';
      }
    });
  }

  onIndividualPriceChange(event: Event, subscriptionId: string): void {
    const input = event.target as HTMLInputElement;
    const rawValue = input.value.replace(/\./g, '');
    let numeric = parseInt(rawValue, 10);

    // Nếu không phải số, gán tạm = 0
    if (isNaN(numeric)) {
      numeric = 0;
    }

    // Hiện cảnh báo nếu < 5tr hoặc > 50tr (KHÔNG ép cứng ở đây)
    if (numeric < 5000000 && numeric !== 0) {
      this.errorMessages[subscriptionId] = 'Giá hiện nhỏ hơn 5.000.000';
    } else if (numeric > 50000000) {
      this.errorMessages[subscriptionId] = 'Giá hiện lớn hơn 50.000.000';
    } else {
      this.errorMessages[subscriptionId] = null;
    }

    // Format lại để hiển thị (dùng toLocaleString)
    // Nếu numeric=0 mà user đang gõ thì có thể cho hiển thị rỗng "" (tuỳ ý)
    this.individualDisplayPrices[subscriptionId] = numeric > 0
      ? numeric.toLocaleString('vi-VN')
      : '';

    // Cập nhật ngay vào ô input
    input.value = this.individualDisplayPrices[subscriptionId];
  }

  onIndividualPriceBlur(event: Event, subscriptionId: string): void {
    const input = event.target as HTMLInputElement;
    const rawValue = input.value.replace(/\./g, '');
    let numeric = parseInt(rawValue, 10);

    if (isNaN(numeric)) {
      numeric = 0;
    }

    // Tại bước blur, mới ép cứng về 5.000.000 ~ 50.000.000
    if (numeric < 5000000) {
      numeric = 5000000;
    } else if (numeric > 50000000) {
      numeric = 50000000;
    }

    // Lưu vào model để lát nữa gọi API
    this.individualPrices[subscriptionId] = numeric;

    // Format lại để hiển thị
    this.individualDisplayPrices[subscriptionId] = numeric.toLocaleString('vi-VN');
    input.value = this.individualDisplayPrices[subscriptionId];

    // Nếu cần hiển thị thông báo ép cứng
    if (numeric === 5000000 || numeric === 50000000) {
      this.errorMessages[subscriptionId] = 'Giá đã được ép về trong khoảng 5.000.000 - 50.000.000';
    } else {
      this.errorMessages[subscriptionId] = null;
    }
  }

  closeModals(): void {
    this.showChildModal = false;
    this.showEditModal = false;
    this.showBatchEditModal = false;
    this.currentSubscription = null;
  }

  createChildSubscription(): void {
    if (this.subscriptionForm.invalid || !this.currentSubscription) return;

    const formValue = this.subscriptionForm.value;
    const parentId = this.currentSubscription.id?.toString() || '';
    const originalParentId = parentId.endsWith('-12') ? parentId.slice(0, -3) : parentId;

    const newSubscription = {
      ...formValue,
      parentSubscriptionId: originalParentId,
      companyTypeID: this.currentSubscription.companyTypeID,
    };

    this.isLoading = true;
    this.subscriptionService.createSubscription(newSubscription).subscribe({
      next: (response) => {
        if (response.success) {
          this.loadChildSubscriptions(this.currentSubscription!);
          this.closeModals();
        }
        this.isLoading = false;
      },
      error: (error) => {
        console.error('Error creating subscription:', error);
        this.isLoading = false;
      }
    });
  }

  updateSubscription(): void {
    if (this.updateForm.invalid || !this.currentSubscription) return;

    const updatedSubscription = {
      ...this.currentSubscription,
      basePrice: this.updateForm.value.basePrice
    };

    this.isLoading = true;
    if (!updatedSubscription.id) {
      console.error('Subscription ID is undefined');
      this.isLoading = false;
      return;
    }

    const originalId = updatedSubscription.id.toString().endsWith('-12')
      ? updatedSubscription.id.toString().slice(0, -3)
      : updatedSubscription.id.toString();

    this.subscriptionService.updateSubscription(originalId, updatedSubscription).subscribe({
      next: (response) => {
        if (response.success) {
          this.loadParentSubscriptions();
          Object.keys(this.expandedCards).forEach(key => {
            if (this.expandedCards[key]) {
              const parent = this.parentSubscriptions.find(p => p.id?.toString() === key);
              if (parent) {
                this.loadChildSubscriptions(parent);
              }
            }
          });
          this.closeModals();
        }
        this.isLoading = false;
      },
      error: (error) => {
        console.error('Error updating subscription:', error);
        toast(error.message);
        this.isLoading = false;
      }
    });
  }

  updateBatchPrices(): void {
    if (this.updateMode === 'common') {
      const basePrice = this.batchUpdateForm.value.basePrice;
      this.isLoading = true;
      const updatePromises = this.selectedParents.map(subscription => {
        const effectivePrice = basePrice;
        const updatedSubscription = { ...subscription, basePrice: effectivePrice };
        const originalId = subscription.id!.toString().endsWith('-12')
          ? subscription.id!.toString().slice(0, -3)
          : subscription.id!.toString();
        return this.subscriptionService.updateSubscription(originalId, updatedSubscription).toPromise();
      });

      Promise.all(updatePromises)
        .then(() => {
          this.loadParentSubscriptions();
          this.selectedParents = [];
          this.closeModals();
          this.isLoading = false;
        })
        .catch(error => {
          console.error('Error in batch update:', error);
          this.isLoading = false;
        });
    } else if (this.updateMode === 'individual') {
      this.isLoading = true;
      const updatePromises = this.selectedParents.map(subscription => {
        const price = this.individualPrices[subscription.id!.toString()] ?? 0;
        if (price < 0) {
          return Promise.reject(`Giá cho ${subscription.subscriptionName} không hợp lệ`);
        }
        const updatedSubscription = { ...subscription, basePrice: price };
        const originalId = subscription.id!.toString().endsWith('-12')
          ? subscription.id!.toString().slice(0, -3)
          : subscription.id!.toString();
        return this.subscriptionService.updateSubscription(originalId, updatedSubscription).toPromise();
      });

      Promise.all(updatePromises)
        .then(() => {
          this.loadParentSubscriptions();
          this.selectedParents = [];
          this.closeModals();
          this.isLoading = false;
        })
        .catch(error => {
          console.error('Error in individual batch update:', error);
          toast(error.message);
          this.isLoading = false;
        });
    }
  }

  formatPrice(price: number): string {
    return new Intl.NumberFormat('vi-VN', {
      style: 'currency',
      currency: 'VND',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(price);
  }

  get basePrice(): number {
    return this.updateForm.value.basePrice ?? 0;
  }

  onPriceChange(event: Event): void {
    const input = event.target as HTMLInputElement;
    const rawValue = input.value.replace(/\./g, '');
    const numeric = parseInt(rawValue, 10) || 0;
    this.updateForm.get('basePrice')?.patchValue(numeric);
    this.updateForm.get('basePrice')?.markAsTouched({ onlySelf: true });
    this.formattedPrice = numeric > 0 ? numeric.toLocaleString('vi-VN') : '';
    input.value = this.formattedPrice;
  }

  onBatchPriceChange(event: Event): void {
    const input = event.target as HTMLInputElement;
    const rawValue = input.value.replace(/\./g, '');
    let numeric = parseInt(rawValue, 10);

    if (isNaN(numeric) || numeric < 0) {
      numeric = 0;
    }
    this.batchUpdateForm.get('basePrice')?.setValue(numeric);
    this.batchUpdateForm.get('basePrice')?.markAsTouched();
    this.formattedBatchPrice = numeric > 0 ? numeric.toLocaleString('vi-VN') : '';
    input.value = this.formattedBatchPrice;
  }
}