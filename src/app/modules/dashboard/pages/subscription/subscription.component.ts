import { Component, OnDestroy, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { toast } from 'ngx-sonner';
import { Subscription as RxSubscription } from 'rxjs';
import { PackageType, Subscription, SubscriptionType } from 'src/app/core/models/subscription.model';
import { SubscriptionService } from 'src/app/core/services/subscription.service';
import { Guid } from 'guid-typescript';

// Models
interface MainPackage {
  id: string | Guid;
  name: string;
  packageType: PackageType;
  deviceLimit: number;
  employeeLimit: number;
  monthlyPrice: number;
  yearlyPrice: number;
  isCurrent?: boolean;
  durationMonths: number;
  originalSubscription?: Subscription;
}

interface ChildPackage {
  id: string | Guid;
  parentId?: string | Guid;
  name: string;
  description: string;
  price: number;
  deviceCount: number;
  employeeCount: number;
  subscriptionType: SubscriptionType;
  originalSubscription?: Subscription;
}

interface FeaturePrice {
  id: string | Guid;
  name: string;
  icon: string;
  price: number;
  createdDate: string;
  subscriptionType: SubscriptionType;
  originalSubscription?: Subscription;
}

@Component({
  selector: 'app-subscription',
  standalone: true,
  imports: [CommonModule, FormsModule, ReactiveFormsModule],
  templateUrl: './subscription.component.html',
  styleUrls: ['./subscription.component.scss'],
})
export class SubscriptionComponent implements OnInit, OnDestroy {
  // Make enum accessible in the template
  SubscriptionType = SubscriptionType;
  PackageType = PackageType;

  // UI State
  activeTab: 'packages' | 'features' = 'packages';
  durationType: 'monthly' | 'yearly' = 'yearly';
  isLoading: boolean = false;

  // Modal State
  showEditMainPackageModal: boolean = false;
  showCreateChildPackageModal: boolean = false;
  showEditFeaturePriceModal: boolean = false;
  editingMainPackage: MainPackage | null = null;
  editingChildPackage: ChildPackage | null = null;
  editingFeaturePrice: FeaturePrice | null = null;

  // Data
  mainPackages: MainPackage[] = [];
  childPackages: ChildPackage[] = [];
  featurePrices: FeaturePrice[] = [];
  filteredFeaturePrices: FeaturePrice[] = [];
  featureSearchTerm: string = '';

  // Form groups
  mainPackageForm: FormGroup;
  childPackageForm: FormGroup;
  featurePriceForm: FormGroup;

  // Subscriptions for cleanup
  private subscriptions: RxSubscription[] = [];

  constructor(private fb: FormBuilder, private subscriptionService: SubscriptionService) {
    // Initialize form groups
    this.mainPackageForm = this.fb.group({
      packageName: ['', Validators.required],
      packageType: [PackageType.Basic, Validators.required],
      deviceCount: [0, [Validators.required, Validators.min(0), Validators.max(100)]],
      employeeCount: [0, [Validators.required, Validators.min(0), Validators.max(1000)]],
      durationMonths: [1, [Validators.required, Validators.min(1)]],
    });

    this.childPackageForm = this.fb.group({
      childPackageName: ['', Validators.required],
      addedDevices: [0, [Validators.required, Validators.min(0), Validators.max(100)]],
      addedEmployees: [0, [Validators.required, Validators.min(0), Validators.max(1000)]],
      estimatedPrice: [0, [Validators.required, Validators.min(0)]],
      parentSubscriptionId: [null],
      subscriptionType: [SubscriptionType.Both],
    });

    this.featurePriceForm = this.fb.group({
      featureId: [''],
      featureName: [{ value: '', disabled: true }],
      price: [0, [Validators.required, Validators.min(0)]],
      subscriptionType: [SubscriptionType.Device],
    });
  }

  ngOnInit(): void {
    this.loadSubscriptions();
  }

  ngOnDestroy(): void {
    // Clean up subscriptions
    this.subscriptions.forEach((sub) => sub.unsubscribe());
  }

  // Helper method to get current package name safely
  getCurrentPackageName(): string {
    const currentPackage = this.mainPackages.find((p) => p.isCurrent);
    return currentPackage ? currentPackage.name : '';
  }

  // Tab and Toggle Functions
  setActiveTab(tab: 'packages' | 'features'): void {
    this.activeTab = tab;
  }

  setDurationType(type: 'monthly' | 'yearly'): void {
    this.durationType = type;
  }

  // Data Loading
  loadSubscriptions(): void {
    this.isLoading = true;
    const sub = this.subscriptionService.getSubscriptions().subscribe({
      next: (subscriptions) => {
        // Process subscriptions into our UI model
        this.processSubscriptions(subscriptions);
        this.isLoading = false;
      },
      error: (error) => {
        console.error('Error loading subscriptions:', error);
        toast.error('Không thể tải dữ liệu gói dịch vụ');
        this.isLoading = false;
      },
    });
    this.subscriptions.push(sub);
  }

  processSubscriptions(subscriptions: Subscription[]): void {
    // Separate main packages and child packages
    const mainPackages: MainPackage[] = [];
    const childPackages: ChildPackage[] = [];
    const featurePrices: FeaturePrice[] = [];

    subscriptions.forEach((sub) => {
      if (!sub.subscriptionType && sub.durationMonths > 0) {
        // Main package (no subscriptionType and durationMonths > 0)
        mainPackages.push(this.mapToMainPackage(sub));
      } else if (sub.subscriptionType && sub.durationMonths === 0) {
        // Child package (has subscriptionType and durationMonths = 0)
        childPackages.push(this.mapToChildPackage(sub));
      } else if (sub.subscriptionType) {
        // Feature price (has subscriptionType)
        featurePrices.push(this.mapToFeaturePrice(sub));
      }
    });

    // Set the first main package as current if none are marked
    if (mainPackages.length > 0 && !mainPackages.some((p) => p.isCurrent)) {
      mainPackages[0].isCurrent = true;
    }

    this.mainPackages = mainPackages;
    this.childPackages = childPackages;
    this.featurePrices = featurePrices;
    this.filteredFeaturePrices = [...featurePrices];
  }

  mapToMainPackage(subscription: Subscription): MainPackage {
    return {
      id: subscription.id || '',
      name: subscription.subscriptionName,
      packageType: subscription.packageType,
      deviceLimit: subscription.deviceCount,
      employeeLimit: subscription.maxEmployees,
      monthlyPrice: subscription.basePrice,
      yearlyPrice:
        subscription.durationMonths === 12
          ? subscription.basePrice * 11
          : subscription.basePrice * subscription.durationMonths, // 1 month free for yearly
      durationMonths: subscription.durationMonths,
      isCurrent: false, // Will set one to true after processing
      originalSubscription: subscription,
    };
  }

  mapToChildPackage(subscription: Subscription): ChildPackage {
    // Create description based on device and employee counts
    let description = subscription.description || '';

    if (!description) {
      const deviceText = subscription.deviceCount > 0 ? `Bổ sung thêm ${subscription.deviceCount} thiết bị` : '';
      const employeeText = subscription.maxEmployees > 0 ? `Bổ sung thêm ${subscription.maxEmployees} nhân viên` : '';
      description = [deviceText, employeeText].filter(Boolean).join('\n');
    }

    let subType = SubscriptionType.Both;
    if (subscription.deviceCount > 0 && subscription.maxEmployees === 0) {
      subType = SubscriptionType.Device;
    } else if (subscription.deviceCount === 0 && subscription.maxEmployees > 0) {
      subType = SubscriptionType.Employee;
    }

    return {
      id: subscription.id || '',
      parentId: subscription.parentSubscriptionId,
      name: subscription.subscriptionName,
      description: description,
      price: subscription.basePrice,
      deviceCount: subscription.deviceCount,
      employeeCount: subscription.maxEmployees,
      subscriptionType: subscription.subscriptionType || subType,
      originalSubscription: subscription,
    };
  }

  mapToFeaturePrice(subscription: Subscription): FeaturePrice {
    // Determine icon based on subscription type
    let icon = 'device';
    if (subscription.subscriptionType === SubscriptionType.Device) icon = 'device';
    else if (subscription.subscriptionType === SubscriptionType.Employee) icon = 'user';
    else if (subscription.subscriptionType === SubscriptionType.Both) {
      // Check the name to determine a better icon
      const name = subscription.subscriptionName.toLowerCase();
      if (name.includes('cloud')) icon = 'cloud';
      else if (name.includes('mobile') || name.includes('app')) icon = 'mobile';
    }

    // Format date
    const createdDate = subscription.createdDate
      ? new Date(subscription.createdDate).toLocaleDateString('vi-VN')
      : new Date().toLocaleDateString('vi-VN');

    return {
      id: subscription.id || '',
      name: subscription.subscriptionName,
      icon: icon,
      price: subscription.basePrice,
      createdDate: createdDate,
      subscriptionType: subscription.subscriptionType as SubscriptionType,
      originalSubscription: subscription,
    };
  }

  // Save Functions
  saveMainPackage(): void {
    if (this.mainPackageForm.invalid || !this.editingMainPackage) return;

    const formValues = this.mainPackageForm.value;
    const originalData: Partial<Subscription> = this.editingMainPackage.originalSubscription || {};

    const subscriptionData = {
      ...originalData,
      subscriptionName: formValues.packageName,
      packageType: formValues.packageType,
      subscriptionType: null, // Main packages don't have subscription type
      deviceCount: formValues.deviceCount,
      maxEmployees: formValues.employeeCount,
      durationMonths: this.durationType === 'monthly' ? 1 : 12,
      basePrice: this.editingMainPackage.monthlyPrice,
      description: originalData.description || '',
    };

    this.isLoading = true;
    const sub = this.subscriptionService.updateSubscription(this.editingMainPackage.id, subscriptionData).subscribe({
      next: () => {
        this.isLoading = false;
        toast.success(`Đã cập nhật ${formValues.packageName}`);
        this.closeModal();
        this.loadSubscriptions(); // Reload data
      },
      error: (error) => {
        this.isLoading = false;
        console.error('Error updating subscription:', error);
        toast.error('Không thể cập nhật gói dịch vụ');
      },
    });
    this.subscriptions.push(sub);
  }

  saveChildPackage(): void {
    if (this.childPackageForm.invalid) return;

    const formValues = this.childPackageForm.value;
    const isEditing = !!this.editingChildPackage;

    // Create description
    const deviceText = formValues.addedDevices > 0 ? `Bổ sung thêm ${formValues.addedDevices} thiết bị` : '';
    const employeeText = formValues.addedEmployees > 0 ? `Bổ sung thêm ${formValues.addedEmployees} nhân viên` : '';
    const description = [deviceText, employeeText].filter(Boolean).join('\n');

    // Determine subscription type
    let subType = formValues.subscriptionType || SubscriptionType.Both;
    if (formValues.addedDevices > 0 && formValues.addedEmployees === 0) {
      subType = SubscriptionType.Device;
    } else if (formValues.addedDevices === 0 && formValues.addedEmployees > 0) {
      subType = SubscriptionType.Employee;
    }

    // Create subscription data
    const originalData: Partial<Subscription> = isEditing ? this.editingChildPackage?.originalSubscription || {} : {};

    // Common data for both create and update
    const subscriptionData = {
      ...originalData,
      subscriptionName: formValues.childPackageName,
      packageType: originalData.packageType || PackageType.Basic, // Keep original or set default
      subscriptionType: subType,
      deviceCount: formValues.addedDevices,
      maxEmployees: formValues.addedEmployees,
      basePrice: formValues.estimatedPrice,
      parentSubscriptionId: formValues.parentSubscriptionId || this.mainPackages.find((p) => p.isCurrent)?.id,
      description: description,
      durationMonths: 0, // Child packages have durationMonths = 0
    };

    this.isLoading = true;
    let sub;

    if (isEditing) {
      // Update existing
      sub = this.subscriptionService.updateSubscription(this.editingChildPackage?.id, subscriptionData).subscribe({
        next: () => {
          this.isLoading = false;
          toast.success(`Đã cập nhật ${formValues.childPackageName}`);
          this.closeModal();
          this.loadSubscriptions();
        },
        error: (error) => {
          this.isLoading = false;
          console.error('Error updating child package:', error);
          toast.error('Không thể cập nhật gói dịch vụ con');
        },
      });
    } else {
      // Create new
      sub = this.subscriptionService.createSubscription(subscriptionData).subscribe({
        next: () => {
          this.isLoading = false;
          toast.success(`Đã tạo ${formValues.childPackageName}`);
          this.closeModal();
          this.loadSubscriptions();
        },
        error: (error) => {
          this.isLoading = false;
          console.error('Error creating child package:', error);
          toast.error('Không thể tạo gói dịch vụ con');
        },
      });
    }

    this.subscriptions.push(sub);
  }

  deleteChildPackage(childPkg: ChildPackage, event: MouseEvent): void {
    event.stopPropagation();
    if (confirm(`Bạn có chắc chắn muốn xóa ${childPkg.name}?`)) {
      this.isLoading = true;
      const sub = this.subscriptionService.deleteSubscription(childPkg.id).subscribe({
        next: () => {
          this.isLoading = false;
          toast.success(`Đã xóa ${childPkg.name}`);
          // Filter out the deleted package immediately for UI responsiveness
          this.childPackages = this.childPackages.filter((c) => c.id !== childPkg.id);
        },
        error: (error) => {
          this.isLoading = false;
          console.error('Error deleting child package:', error);
          toast.error('Không thể xóa gói dịch vụ con');
        },
      });
      this.subscriptions.push(sub);
    }
  }

  saveFeaturePrice(): void {
    if (this.featurePriceForm.invalid || !this.editingFeaturePrice) return;

    const formValues = this.featurePriceForm.value;
    const originalData = this.editingFeaturePrice.originalSubscription || {};

    const subscriptionData = {
      ...originalData,
      basePrice: formValues.price,
      subscriptionType: formValues.subscriptionType || this.editingFeaturePrice.subscriptionType,
    };

    this.isLoading = true;
    const sub = this.subscriptionService.updateSubscription(this.editingFeaturePrice.id, subscriptionData).subscribe({
      next: () => {
        this.isLoading = false;
        // Update local data for immediate UI feedback
        const index = this.featurePrices.findIndex((f) => f.id === this.editingFeaturePrice?.id);
        if (index > -1) {
          this.featurePrices[index].price = formValues.price;
          this.filterFeatures(); // Refresh filtered list
        }
        toast.success(`Đã cập nhật giá cho ${this.editingFeaturePrice?.name}`);
        this.closeModal();
      },
      error: (error) => {
        this.isLoading = false;
        console.error('Error updating feature price:', error);
        toast.error('Không thể cập nhật đơn giá');
      },
    });
    this.subscriptions.push(sub);
  }

  // Modal Functions
  openEditMainPackage(pkg: MainPackage): void {
    this.editingMainPackage = pkg;
    this.mainPackageForm.patchValue({
      packageName: pkg.name,
      packageType: pkg.packageType,
      deviceCount: pkg.deviceLimit,
      employeeCount: pkg.employeeLimit,
      durationMonths: pkg.durationMonths,
    });
    this.showEditMainPackageModal = true;
  }

  openAddChildPackage(): void {
    // Reset form for new entry
    this.editingChildPackage = null;
    this.childPackageForm.reset({
      childPackageName: '',
      addedDevices: 0,
      addedEmployees: 0,
      estimatedPrice: 0,
      parentSubscriptionId: this.mainPackages.find((p) => p.isCurrent)?.id || null,
      subscriptionType: SubscriptionType.Both,
    });
    this.showCreateChildPackageModal = true;
  }

  openEditChildPackage(childPkg: ChildPackage): void {
    this.editingChildPackage = childPkg;
    this.childPackageForm.patchValue({
      childPackageName: childPkg.name,
      addedDevices: childPkg.deviceCount,
      addedEmployees: childPkg.employeeCount,
      estimatedPrice: childPkg.price,
      parentSubscriptionId: childPkg.parentId,
      subscriptionType: childPkg.subscriptionType,
    });
    this.showCreateChildPackageModal = true;
  }

  openEditFeaturePrice(feature: FeaturePrice): void {
    this.editingFeaturePrice = feature;
    this.featurePriceForm.patchValue({
      featureId: feature.id,
      featureName: feature.name,
      price: feature.price,
      subscriptionType: feature.subscriptionType,
    });
    this.showEditFeaturePriceModal = true;
  }

  closeModal(): void {
    this.showEditMainPackageModal = false;
    this.showCreateChildPackageModal = false;
    this.showEditFeaturePriceModal = false;
    this.editingMainPackage = null;
    this.editingChildPackage = null;
    this.editingFeaturePrice = null;
  }

  // Helper Functions
  formatPrice(price: number): string {
    return new Intl.NumberFormat('vi-VN', {
      style: 'currency',
      currency: 'VND',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(price);
  }

  filterFeatures(): void {
    const term = this.featureSearchTerm.toLowerCase().trim();
    if (!term) {
      this.filteredFeaturePrices = [...this.featurePrices];
    } else {
      this.filteredFeaturePrices = this.featurePrices.filter((feature) => feature.name.toLowerCase().includes(term));
    }
  }

  refreshFeatures(): void {
    this.isLoading = true;
    this.featureSearchTerm = '';
    this.loadSubscriptions();
  }

  selectMainPackage(selectedPkg: MainPackage): void {
    this.mainPackages.forEach((pkg) => (pkg.isCurrent = pkg.id === selectedPkg.id));
  }
}
