import { Component, OnDestroy, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { toast } from 'ngx-sonner';
import { Subscription as RxSubscription } from 'rxjs';
import { PackageType, Subscription, SubscriptionType } from 'src/app/core/models/subscription.model';
import { SubscriptionService } from 'src/app/core/services/subscription.service';
import { Guid } from 'guid-typescript';
import { CompanyType } from 'src/app/core/models/company-type.model';
import { CompanyTypeService } from 'src/app/core/services/company-type.service';
import { FeaturePricing, FeatureType } from 'src/app/core/models/feature-pricing.model';
import { FeaturePricingService } from 'src/app/core/services/feature-pricing.service';

// Models
interface MainPackage {
  id: Guid;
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
  id: Guid;
  name: string;
  description: string;
  price: number;
  deviceCount: number;
  employeeCount: number;
  subscriptionType: SubscriptionType;
  companyTypeID: CompanyType['typeName'];
  originalSubscription?: Subscription;
}

interface FeaturePrice {
  id: Guid;
  name: string;
  icon: string;
  price: number;
  subscriptionType: SubscriptionType;
  originalFeaturePricing?: FeaturePricing;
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
  companyTypes: CompanyType[] = [];
  companyTypeForm: FormGroup;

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
  editingFeaturePrice: FeaturePricing | null = null;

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

  featurePricingList!: FeaturePricing[]; // Giả sử bạn đã có giá trị của tất cả các featureType
  selectedFeature: FeaturePricing | null = null;
  // Subscriptions for cleanup
  private subscriptions: RxSubscription[] = [];

  featurePageIndex: number = 1;
  featurePageSize: number = 10;
  featurePricingItems: FeaturePricing[] = [];
  selectedFeatureTypeFilter: SubscriptionType | undefined;
  selectedFeatureType: FeatureType | undefined;

  estimatedPrice: number = 0; // Giá ước tính cho gói con
  formattedPrice: string = '';

  constructor(
    private fb: FormBuilder,
    private subscriptionService: SubscriptionService,
    private companyTypeService: CompanyTypeService,
    private featurePricingService: FeaturePricingService,
  ) {
    this.companyTypeForm = this.fb.group({
      companyType: [null], // Trường chọn công ty
    });
    this.updateFormattedPrice();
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
      addedDevices: [0, [Validators.min(0), Validators.max(100)]],
      addedEmployees: [0, [Validators.min(0), Validators.max(1000)]],
      estimatedPrice: [0, [Validators.min(0)]],
      subscriptionType: [SubscriptionType.Both],
      companyTypeID: [null, Validators.required],
    });

    this.featurePriceForm = this.fb.group({
      featureId: [''],
      featureName: [{ value: '', disabled: true }],
      price: [0, [Validators.required, Validators.min(0)]],
      subscriptionType: [SubscriptionType.Device],
    });
    this.loadFeaturePricing();
  }

  // Lấy tất cả các giá trị FeaturePricing từ API
  loadFeaturePricing(resetPage: boolean = false): void {
    if (resetPage) {
      this.featurePageIndex = 1;
    }
    this.featurePricingService
      .getAll(1, 100) // Hoặc sử dụng tham số tùy chỉnh
      .subscribe((response) => {
        this.featurePricingList = response.data;
      });
  }

  calculateEstimatedPrice(): void {
    const formValues = this.childPackageForm.value;

    // Reset estimatedPrice to 0 before recalculating
    this.estimatedPrice = 0;

    // Special handling for BOTH type since we don't have a BOTH feature type
    if (formValues.subscriptionType === SubscriptionType.Both) {
      // For BOTH type, find the Device and Employee feature types by string comparison
      const deviceFeature = this.featurePricingList.find(
        (feature) => feature.featureType === 'DEVICE' || feature.featureType.toLowerCase() === 'device',
      );

      const employeeFeature = this.featurePricingList.find(
        (feature) => feature.featureType === 'EMPLOYEE' || feature.featureType.toLowerCase() === 'employee',
      );

      // Calculate using actual feature prices for each type
      if (deviceFeature && formValues.addedDevices > 0) {
        this.estimatedPrice += formValues.addedDevices * deviceFeature.price;
      }

      if (employeeFeature && formValues.addedEmployees > 0) {
        this.estimatedPrice += formValues.addedEmployees * employeeFeature.price;
      }
    } else if (this.selectedFeature) {
      // Fixed brace style here - else starts on same line as closing brace
      // If subscription type is Device
      if (formValues.subscriptionType === SubscriptionType.Device) {
        this.estimatedPrice += formValues.addedDevices * this.selectedFeature.price;
      }

      // If subscription type is Employee
      if (formValues.subscriptionType === SubscriptionType.Employee) {
        this.estimatedPrice += formValues.addedEmployees * this.selectedFeature.price;
      }
    }

    // Update the estimated price in the form
    this.childPackageForm.patchValue({
      estimatedPrice: this.estimatedPrice,
    });

    // Update the formatted price display
    this.updateFormattedPrice();
  }

  onEstimatedPriceChange(value: number): void {
    // Cập nhật giá trị số và cập nhật lại giá trị hiển thị định dạng
    this.estimatedPrice = value;
    this.updateFormattedPrice();
  }
  // Cập nhật feature type và chọn feature tương ứng khi thay đổi subscriptionType
  onSubscriptionTypeChange(): void {
    const subscriptionType = this.childPackageForm.value.subscriptionType;
    console.log('Selected subscription type:', subscriptionType);

    // For debugging - log all available feature types
    console.log(
      'Available features:',
      this.featurePricingList.map((f) => `${f.featureType} (${typeof f.featureType})`),
    );

    // First try exact match
    this.selectedFeature = this.featurePricingList.find((feature) => feature.featureType === subscriptionType) || null;

    // If no match, try case-insensitive
    if (!this.selectedFeature) {
      this.selectedFeature =
        this.featurePricingList.find(
          (feature) => feature.featureType.toLowerCase() === subscriptionType.toLowerCase(),
        ) || null;
    }

    // If still no match and type is BOTH, try to find a default feature or the first available
    if (!this.selectedFeature && subscriptionType === SubscriptionType.Both) {
      // Try to find a BOTH type feature first
      this.selectedFeature =
        this.featurePricingList.find((feature) => feature.featureType.toLowerCase() === 'both') || null;

      // If no BOTH type found, use the first feature as fallback
      if (!this.selectedFeature && this.featurePricingList.length > 0) {
        this.selectedFeature = this.featurePricingList[0];
        console.log('Using fallback feature:', this.selectedFeature);
      }
    }

    console.log('Selected feature:', this.selectedFeature);

    // Calculate price even if no feature is found (it will just be 0)
    this.calculateEstimatedPrice();
  }

  ngOnInit(): void {
    this.loadSubscriptions();
    this.loadFeaturePricing();
    this.companyTypeService.getCompanyTypes().subscribe({
      next: (response) => {
        this.companyTypes = response.data || [];
      },
      error: (err) => {
        console.error('Error fetching company types:', err);
      },
    });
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
    // Có thể cần phải đặt lại gói đã chọn nếu chuyển đổi giữa chế độ xem
    if (this.filteredMainPackages.length > 0 && !this.filteredMainPackages.some((p) => p.isCurrent)) {
      this.filteredMainPackages[0].isCurrent = true;
    }
  }

  get filteredMainPackages(): MainPackage[] {
    const durationMonths = this.durationType === 'monthly' ? 1 : 12;
    return this.mainPackages.filter((pkg) => pkg.durationMonths === durationMonths);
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
      id: (subscription.id as Guid) || Guid.create(),
      name: subscription.subscriptionName,
      packageType: subscription.packageType,
      deviceLimit: subscription.deviceCount,
      employeeLimit: subscription.maxEmployees,
      monthlyPrice: subscription.basePrice,
      yearlyPrice: subscription.basePrice,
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
      name: subscription.subscriptionName,
      description: description,
      price: subscription.basePrice,
      deviceCount: subscription.deviceCount,
      employeeCount: subscription.maxEmployees,
      subscriptionType: subscription.subscriptionType || subType,
      originalSubscription: subscription,
      companyTypeID: subscription.companyTypeID?.toString() || '',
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

    return {
      id: subscription.id || '',
      name: subscription.subscriptionName,
      icon: icon,
      price: subscription.basePrice,
      subscriptionType: subscription.subscriptionType as SubscriptionType,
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

    // Tạo mô tả
    const deviceText = formValues.addedDevices > 0 ? `Bổ sung thêm ${formValues.addedDevices} thiết bị` : '';
    const employeeText = formValues.addedEmployees > 0 ? `Bổ sung thêm ${formValues.addedEmployees} nhân viên` : '';
    const description = [deviceText, employeeText].filter(Boolean).join('\n');

    // Xác định loại gói
    let subType = formValues.subscriptionType || SubscriptionType.Both;
    if (formValues.addedDevices > 0 && formValues.addedEmployees === 0) {
      subType = SubscriptionType.Device;
    } else if (formValues.addedDevices === 0 && formValues.addedEmployees > 0) {
      subType = SubscriptionType.Employee;
    }

    // Tạo dữ liệu gói
    const originalData: Partial<Subscription> = isEditing ? this.editingChildPackage?.originalSubscription || {} : {};

    // Dữ liệu chung cho cả tạo mới và cập nhật
    const subscriptionData = {
      ...originalData,
      subscriptionName: formValues.childPackageName,
      packageType: originalData.packageType || PackageType.Basic, // Giữ nguyên loại gói gốc hoặc mặc định
      subscriptionType: subType,
      deviceCount: formValues.addedDevices,
      maxEmployees: formValues.addedEmployees,
      basePrice: formValues.estimatedPrice,
      description: description,
      durationMonths: 0, // Gói con có durationMonths = 0
      companyTypeID: formValues.companyTypeID, // Thêm companyId vào đây
    };

    this.isLoading = true;
    let sub;

    if (isEditing) {
      // Cập nhật gói con hiện tại
      sub = this.subscriptionService.updateSubscription(this.editingChildPackage?.id, subscriptionData).subscribe({
        next: () => {
          this.isLoading = false;
          toast.success(`Đã cập nhật ${formValues.childPackageName}`);
          this.closeModal();
          this.loadSubscriptions();
          this.loadFeaturePricing(); // Reload feature pricing if needed
        },
        error: (error) => {
          this.isLoading = false;
          console.error('Error updating child package:', error);
          toast.error('Không thể cập nhật gói dịch vụ con');
        },
      });
    } else {
      // Tạo gói con mới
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

  // saveFeaturePrice(): void {
  //   if (this.featurePriceForm.invalid || !this.editingFeaturePrice) return;

  //   const formValues = this.featurePriceForm.value;
  //   const originalData = this.editingFeaturePrice.originalSubscription || {};

  //   const subscriptionData = {
  //     ...originalData,
  //     basePrice: formValues.price,
  //     subscriptionType: formValues.subscriptionType || this.editingFeaturePrice.subscriptionType,
  //   };

  //   this.isLoading = true;
  //   const sub = this.subscriptionService.updateSubscription(this.editingFeaturePrice.id, subscriptionData).subscribe({
  //     next: () => {
  //       this.isLoading = false;
  //       // Update local data for immediate UI feedback
  //       const index = this.featurePrices.findIndex((f) => f.id === this.editingFeaturePrice?.id);
  //       if (index > -1) {
  //         this.featurePrices[index].price = formValues.price;
  //         this.filterFeatures(); // Refresh filtered list
  //       }
  //       toast.success(`Đã cập nhật giá cho ${this.editingFeaturePrice?.name}`);
  //       this.closeModal();
  //     },
  //     error: (error) => {
  //       this.isLoading = false;
  //       console.error('Error updating feature price:', error);
  //       toast.error('Không thể cập nhật đơn giá');
  //     },
  //   });
  //   this.subscriptions.push(sub);
  // }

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
      subscriptionType: SubscriptionType.Both,
    });
    this.showCreateChildPackageModal = true;
  }

  openEditChildPackage(childPkg: ChildPackage): void {
    this.editingChildPackage = childPkg;
    this.estimatedPrice = childPkg.price;

    this.childPackageForm.patchValue({
      childPackageName: childPkg.name,
      addedDevices: childPkg.deviceCount,
      addedEmployees: childPkg.employeeCount,
      estimatedPrice: childPkg.price,
      subscriptionType: childPkg.subscriptionType,
      companyTypeID: childPkg.companyTypeID,
    });

    this.updateFormattedPrice();
    this.showCreateChildPackageModal = true;
  }

  openEditFeaturePrice(feature: FeaturePricing): void {
    this.editingFeaturePrice = feature;
    this.featurePriceForm.patchValue({
      featureId: feature.id,
      featureName: feature.featureName,
      price: feature.price,
      subscriptionType: feature.featureType,
    });
    this.showEditFeaturePriceModal = true;
  }

  closeModal(): void {
    this.showEditMainPackageModal = false;
    this.showCreateChildPackageModal = false;
    this.showEditFeaturePriceModal = false;
    this.editingMainPackage = null;
    this.editingChildPackage = null;
    this.estimatedPrice = 0;
    this.editingFeaturePrice = null;
  }

  // filterFeatures(): void {
  //   const term = this.featureSearchTerm.toLowerCase().trim();
  //   if (!term) {
  //     this.filteredFeaturePrices = [...this.featurePrices];
  //   } else {
  //     this.filteredFeaturePrices = this.featurePrices.filter((feature) => feature.name.toLowerCase().includes(term));
  //   }
  // }

  // refreshFeatures(): void {
  //   this.isLoading = true;
  //   this.featureSearchTerm = '';
  //   this.loadSubscriptions();
  // }

  selectMainPackage(selectedPkg: MainPackage): void {
    this.mainPackages.forEach((pkg) => (pkg.isCurrent = pkg.id === selectedPkg.id));
  }

  updateFormattedPrice(): void {
    this.formattedPrice = this.formatPrice(this.estimatedPrice);
  }

  formatPrice(price: number): string {
    return new Intl.NumberFormat('vi-VN', {
      style: 'currency',
      currency: 'VND',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    })
      .format(price)
      .replace('₫', ' đ'); // Thay thế ₫ thành "đ"
  }

  onSubmit(): void {
    const selectedCompanyType = this.companyTypeForm.get('companyType')?.value;
    console.log('Selected Company Type:', selectedCompanyType);
  }

  // loadFeaturePricing(resetPage: boolean = false): void {
  //   if (resetPage) {
  //     this.featurePageIndex = 1;
  //   }

  //   this.isLoading = true;
  //   this.featurePricingService
  //     .getAll(this.featurePageIndex, this.featurePageSize, this.featureSearchTerm, this.selectedFeatureType)
  //     .subscribe({
  //       next: (response) => {
  //         this.featurePricingItems = response.data;
  //         // Chuyển đổi FeaturePricing[] thành FeaturePrice[] để hiển thị
  //         this.featurePrices = this.mapFeaturePricingToFeaturePrice(this.featurePricingItems);
  //         this.filteredFeaturePrices = [...this.featurePrices];
  //         this.isLoading = false;
  //       },
  //       error: (error) => {
  //         console.error('Error loading feature pricing:', error);
  //         toast.error('Không thể tải dữ liệu đơn giá chức năng');
  //         this.isLoading = false;
  //       },
  //     });
  // }

  // Thêm phương thức chuyển đổi từ FeaturePricing sang FeaturePrice
  mapFeaturePricingToFeaturePrice(featurePricings: FeaturePricing[]): FeaturePrice[] {
    return featurePricings.map((fp) => {
      // Xác định icon dựa trên loại chức năng
      let icon = 'device';
      if (fp.featureType.toLowerCase() === 'employee') {
        icon = 'user';
      } else if (fp.featureType.toLowerCase() === 'cloud') {
        icon = 'cloud';
      } else if (fp.featureType.toLowerCase() === 'mobile' || fp.featureType.toLowerCase() === 'app') {
        icon = 'mobile';
      }

      // Chuyển đổi ngày tạo sang định dạng Việt Nam
      return {
        id: typeof fp.id === 'string' ? Guid.parse(fp.id) : fp.id,
        name: fp.featureName,
        icon: icon,
        price: fp.price,
        subscriptionType: this.mapFeatureTypeToSubscriptionType(fp.featureType),
        originalFeaturePricing: fp,
      };
    });
  }

  // Hàm chuyển đổi từ FeatureType sang SubscriptionType
  mapFeatureTypeToSubscriptionType(featureType: string): SubscriptionType {
    switch (featureType.toLowerCase()) {
      case 'device':
        return SubscriptionType.Device;
      case 'employee':
        return SubscriptionType.Employee;
      case 'both':
        return SubscriptionType.Both;
      default:
        return SubscriptionType.Device;
    }
  }

  // Cập nhật phương thức filterFeatures()
  filterFeatures(): void {
    // Nếu đang dùng tìm kiếm server-side, gọi API với searchTerm
    if (this.featureSearchTerm.length > 2) {
      this.loadFeaturePricing(true);
    } else if (this.featureSearchTerm.length === 0) {
      // Nếu xóa hết từ khóa tìm kiếm, tải lại tất cả
      this.loadFeaturePricing(true);
    }
  }

  // Cập nhật phương thức refreshFeatures()
  refreshFeatures(): void {
    this.featureSearchTerm = '';
    this.selectedFeatureType = undefined;
    this.loadFeaturePricing(true);
  }

  // Thêm phương thức lọc theo loại chức năng
  filterByFeatureType(featureType?: any): void {
    if (featureType && typeof featureType === 'string') {
      this.selectedFeatureType = featureType as FeatureType;
    } else {
      this.selectedFeatureType = undefined;
    }
    this.loadFeaturePricing(true);
  }

  // Cập nhật phương thức saveFeaturePrice()
  saveFeaturePrice(): void {
    if (this.featurePriceForm.invalid || !this.editingFeaturePrice) return;

    const formValues = this.featurePriceForm.value;
    this.isLoading = true;

    // Sử dụng API mới để cập nhật giá
    this.featurePricingService.updatePrice(this.editingFeaturePrice.id, formValues.price).subscribe({
      next: () => {
        this.isLoading = false;

        // Cập nhật dữ liệu local để UI phản hồi ngay lập tức
        const index = this.featurePrices.findIndex((f) => f.id === this.editingFeaturePrice?.id);
        if (index > -1) {
          this.featurePrices[index].price = formValues.price;
          // Cũng cập nhật trong mảng filteredFeaturePrices
          const filteredIndex = this.filteredFeaturePrices.findIndex((f) => f.id === this.editingFeaturePrice?.id);
          if (filteredIndex > -1) {
            this.filteredFeaturePrices[filteredIndex].price = formValues.price;
          }
        }

        this.loadFeaturePricing(); // Tải lại dữ liệu nếu cần
        toast.success(`Đã cập nhật giá cho ${this.editingFeaturePrice?.featureName}`);
        this.closeModal();
      },
      error: (error) => {
        this.isLoading = false;
        console.error('Error updating feature price:', error);
        toast.error('Không thể cập nhật đơn giá');
      },
    });
  }
}
