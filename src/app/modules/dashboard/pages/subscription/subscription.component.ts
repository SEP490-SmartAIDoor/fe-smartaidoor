import { ChangeDetectorRef, Component, OnDestroy, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { toast } from 'ngx-sonner';
import { Subscription as RxSubscription, debounceTime } from 'rxjs';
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
  price: number;
  isCurrent?: boolean;
  durationMonths: number;
  companyTypeID?: string | Guid;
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
  durationType: 'monthly' | 'yearly' = 'monthly';
  isLoading: boolean = false;

  // Modal State
  showEditMainPackageModal: boolean = false;
  showCreateChildPackageModal: boolean = false;
  showEditFeaturePriceModal: boolean = false;
  showDeleteChildPackageModal: boolean = false;
  editingMainPackage: MainPackage | null = null;
  editingChildPackage: ChildPackage | null = null;
  editingFeaturePrice: FeaturePricing | null = null;
  packageToDelete: ChildPackage | null = null;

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
  originalFeaturePricingList: FeaturePricing[] = [];

  featurePageIndex: number = 1;
  featurePageSize: number = 10;
  featurePricingItems: FeaturePricing[] = [];
  selectedFeatureTypeFilter: SubscriptionType | undefined;
  selectedFeatureType: FeatureType | undefined;

  estimatedPrice: number = 0; // Giá ước tính cho gói con
  formattedPrice: string = '';
  private rawPrice: number = 0;
  formattedPriceDisplay: string = '';

  constructor(
    private fb: FormBuilder,
    private subscriptionService: SubscriptionService,
    private companyTypeService: CompanyTypeService,
    private featurePricingService: FeaturePricingService,
    private cdr: ChangeDetectorRef,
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
      estimatedPrice: [0, [Validators.min(0)]],
      description: [''],
      companyTypeID: [null, Validators.required],
    });

    this.childPackageForm = this.fb.group({
      childPackageName: ['', Validators.required],
      addedDevices: [0, [Validators.min(0), Validators.max(100)]],
      addedEmployees: [0, [Validators.min(0), Validators.max(1000)]],
      estimatedPrice: [0, [Validators.min(0)]],
      subscriptionType: [SubscriptionType.Both],
      companyTypeID: [null, Validators.required],
      packageType: [PackageType.Basic, Validators.required],
    });

    this.featurePriceForm = this.fb.group({
      featureId: [''],
      featureName: [{ value: '', disabled: true }],
      price: [0, [Validators.required, Validators.min(0)]],
      subscriptionType: [SubscriptionType.Device],
      featureSearchTerm: [''],
    });
    this.loadFeaturePricing();
  }

  logModalRendered(): void {
    console.log('Child Package Modal is rendered in the DOM');
  }

  // Lấy tất cả các giá trị FeaturePricing từ API
  loadFeaturePricing(resetPage: boolean = false): void {
    if (resetPage) {
      this.featurePageIndex = 1;
    }

    this.isLoading = true;
    this.featurePricingService.getAll(this.featurePageIndex, this.featurePageSize).subscribe({
      next: (response) => {
        // Lưu lại danh sách gốc để có thể phục hồi khi refresh
        this.originalFeaturePricingList = [...response.data];
        // Danh sách hiển thị ban đầu
        this.featurePricingList = [...response.data];
        this.isLoading = false;
      },
      error: (error) => {
        console.error('Error loading feature pricing:', error);
        toast.error('Không thể tải dữ liệu đơn giá chức năng');
        this.isLoading = false;
      },
    });
  }

  // Phương thức để tính toán và cập nhật giá
  updateEstimatedPrice(): void {
    if (this.mainPackageForm.invalid || !this.editingMainPackage || !this.featurePricingList) {
      return;
    }

    const formValues = this.mainPackageForm.value;
    const durationMonths = this.durationType === 'monthly' ? 1 : 12;

    // Tính toán giá dựa trên deviceCount, employeeCount và durationMonths
    const { price, monthlyPrice } = this.calculateEstimatedMainPrice(
      formValues.employeeCount || 0,
      formValues.deviceCount || 0,
      durationMonths,
    );

    // Cập nhật editingMainPackage
    this.editingMainPackage.price = price;
    this.editingMainPackage.monthlyPrice = monthlyPrice;

    // Cập nhật estimatedPrice
    this.estimatedPrice = this.durationType === 'monthly' ? monthlyPrice : price;

    // Cập nhật form mà không kích hoạt valueChanges
    this.mainPackageForm.patchValue(
      {
        estimatedPrice: this.estimatedPrice,
      },
      { emitEvent: false },
    );

    // Cập nhật formattedPrice
    this.updateFormattedPrice();
  }

  calculateEstimatedPrice(): void {
    const formValues = this.childPackageForm.value;

    // Reset estimatedPrice to 0 before recalculating
    this.estimatedPrice = 0;

    // Special handling for BOTH type since we don't have a BOTH feature type
    if (formValues.subscriptionType === SubscriptionType.Both) {
      // For BOTH type, find the Device and Employee feature types by string comparison
      const deviceFeature = this.featurePricingList.find(
        (feature) => feature.featureType === 'Device' || feature.featureType.toLowerCase() === 'device',
      );

      const employeeFeature = this.featurePricingList.find(
        (feature) => feature.featureType === 'Employee' || feature.featureType.toLowerCase() === 'employee',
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

  calculateEstimatedMainPrice(
    employeeCount: number,
    deviceCount: number,
    durationMonths: number,
  ): { price: number; monthlyPrice: number } {
    // Tìm đơn giá từ featurePricingList
    const deviceFeature = this.featurePricingList.find((f) => f.featureType === FeatureType.Device);
    const employeeFeature = this.featurePricingList.find((f) => f.featureType === FeatureType.Employee);
    const cloudFeature = this.featurePricingList.find((f) => f.featureType === FeatureType.Cloud);
    const mobileFeature = this.featurePricingList.find((f) => f.featureType === FeatureType.MobileMaintenance);

    const devicePricePerUnit = deviceFeature ? deviceFeature.price : 0;
    const employeePricePerUnit = employeeFeature ? employeeFeature.price : 0;
    const cloudPrice = cloudFeature ? cloudFeature.price : 0;
    const mobilePrice = mobileFeature ? mobileFeature.price : 0;

    // Tính giá thiết bị (không nhân với durationMonths)
    const deviceTotal = deviceCount * devicePricePerUnit;

    // Tính giá nhân viên
    const employeeTotal = employeeCount * employeePricePerUnit;

    // Tính giá tính năng (Cloud + MobileMaintenance + nhân viên)
    const featureTotal = cloudPrice + mobilePrice + employeeTotal;

    // Giá theo tháng (theo công thức của bạn)
    const monthlyPrice = featureTotal * durationMonths;

    // Tổng giá (theo công thức của bạn)
    const price = deviceTotal + durationMonths * featureTotal;

    return { price, monthlyPrice };
  }

  onEstimatedPriceMainChange(estimatedPrice: number): void {
    if (estimatedPrice >= 0 && this.editingMainPackage) {
      const durationMonths = this.durationType === 'monthly' ? 1 : 12;
      const monthlyPrice = this.durationType === 'monthly' ? estimatedPrice : estimatedPrice / durationMonths;

      // Cập nhật editingMainPackage
      this.editingMainPackage.price = estimatedPrice;
      this.editingMainPackage.monthlyPrice = monthlyPrice;

      // Cập nhật estimatedPrice
      this.estimatedPrice = estimatedPrice;

      // Cập nhật form mà không kích hoạt valueChanges
      this.mainPackageForm.patchValue(
        {
          estimatedPrice: estimatedPrice,
        },
        { emitEvent: false },
      );

      // Cập nhật formattedPrice
      this.updateFormattedPrice();
    }
  }
  onSubscriptionTypeMainChange(): void {
    const subscriptionType = this.mainPackageForm.value.subscriptionType;
    console.log('Selected subscription type:', subscriptionType);

    // Gói con luôn là BOTH, nên không cần tìm selectedFeature
    this.selectedFeature = null;

    // Tính giá ngay lập tức
    this.calculateEstimatedPrice();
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

    // Debounce search input
    const featureSearchTermControl = this.featurePriceForm.get('featureSearchTerm');
    if (featureSearchTermControl) {
      const subscription = featureSearchTermControl.valueChanges.pipe(debounceTime(300)).subscribe((term) => {
        this.featureSearchTerm = term || ''; // Ensure term is a string
        this.filterFeatures();
      });
      this.subscriptions.push(subscription);
    }

    this.mainPackageForm
      .get('deviceCount')
      ?.valueChanges.pipe(debounceTime(300))
      .subscribe(() => this.updateEstimatedPrice());

    this.mainPackageForm
      .get('employeeCount')
      ?.valueChanges.pipe(debounceTime(300))
      .subscribe(() => this.updateEstimatedPrice());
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

    // Lọc các gói có durationMonths phù hợp
    const filtered = this.mainPackages.filter((pkg) => pkg.durationMonths === durationMonths);

    // Sắp xếp theo thứ tự ưu tiên: Cơ bản -> Tiêu chuẩn -> Cao cấp
    return filtered.sort((a, b) => {
      // Định nghĩa thứ tự ưu tiên cho từng loại gói
      const packageOrder: Record<string, number> = {
        BASIC: 1, // Gói cơ bản
        STANDARD: 2, // Gói tiêu chuẩn
        PREMIUM: 3, // Gói cao cấp
      };

      // So sánh theo thứ tự ưu tiên
      return packageOrder[a.packageType] - packageOrder[b.packageType];
    });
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
      if (sub) {
        // Ensure sub is defined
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
    // Xác định monthlyPrice
    let monthlyPrice: number;

    // Ưu tiên monthlyPrice từ API nếu có
    if (subscription.monthlyPrice !== undefined && subscription.monthlyPrice !== null) {
      monthlyPrice = subscription.monthlyPrice;
    } else {
      // Nếu không có monthlyPrice từ API, tính từ basePrice và durationMonths
      monthlyPrice =
        subscription.durationMonths > 0 ? subscription.basePrice / subscription.durationMonths : subscription.basePrice;
    }

    return {
      id: (subscription.id as Guid) || Guid.create(),
      name: subscription.subscriptionName,
      packageType: subscription.packageType,
      deviceLimit: subscription.deviceCount,
      employeeLimit: subscription.maxEmployees,
      monthlyPrice: monthlyPrice,
      price: subscription.basePrice,
      durationMonths: subscription.durationMonths,
      companyTypeID: subscription.companyTypeID,
      isCurrent: false,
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
      basePrice: this.editingMainPackage.price, // Sử dụng price thay vì monthlyPrice
      monthlyPrice: this.editingMainPackage.monthlyPrice,
      description: formValues.description || '',
      companyTypeID: formValues.companyTypeID,
    };

    this.isLoading = true;
    const sub = this.subscriptionService.updateSubscription(this.editingMainPackage.id, subscriptionData).subscribe({
      next: () => {
        this.isLoading = false;
        toast.success(`Đã cập nhật ${formValues.packageName}`);
        this.closeModal();
        this.loadSubscriptions();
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

    const formValues = this.childPackageForm.getRawValue(); // Lấy cả giá trị từ trường bị vô hiệu hóa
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
      packageType: formValues.packageType || PackageType.Basic, // Giữ nguyên loại gói gốc hoặc mặc định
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
      // Cập nhật gói con hiện tại - giữ nguyên số lượng thiết bị và nhân viên
      // Đảm bảo dữ liệu thiết bị và nhân viên không thay đổi khi cập nhật
      const updateData = {
        ...subscriptionData,
        deviceCount: this.editingChildPackage?.deviceCount ?? 0,
        maxEmployees: this.editingChildPackage?.employeeCount,
      };

      sub = this.subscriptionService.updateSubscription(this.editingChildPackage?.id, updateData).subscribe({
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
  // Modal Functions
  openEditMainPackage(pkg: MainPackage): void {
    // Đóng các modal khác trước khi mở modal mới
    this.showCreateChildPackageModal = false;
    this.showEditFeaturePriceModal = false;

    this.editingMainPackage = { ...pkg };
    this.showEditMainPackageModal = true;

    // Kiểm tra xem featurePricingList đã được tải chưa
    if (!this.featurePricingList || this.featurePricingList.length === 0) {
      console.warn('featurePricingList is not loaded yet. Waiting for data...');
      this.loadFeaturePricing(); // Tải lại nếu cần
    }

    // Tính giá ban đầu
    const durationMonths = this.durationType === 'monthly' ? 1 : 12;
    const { price, monthlyPrice } = this.calculateEstimatedMainPrice(
      this.editingMainPackage.employeeLimit,
      this.editingMainPackage.deviceLimit,
      durationMonths,
    );

    // Cập nhật editingMainPackage
    this.editingMainPackage.price = price;
    this.editingMainPackage.monthlyPrice = monthlyPrice;

    // Cập nhật estimatedPrice
    this.estimatedPrice = this.durationType === 'monthly' ? monthlyPrice : price;

    // Cập nhật form mà không kích hoạt valueChanges
    this.mainPackageForm.patchValue(
      {
        packageName: this.editingMainPackage.name,
        packageType: this.editingMainPackage.packageType,
        deviceCount: this.editingMainPackage.deviceLimit,
        employeeCount: this.editingMainPackage.employeeLimit,
        durationMonths: durationMonths,
        estimatedPrice: this.estimatedPrice,
        description: this.editingMainPackage.originalSubscription?.description || '',
        companyTypeID: this.editingMainPackage.companyTypeID || null,
      },
      { emitEvent: false }, // Ngăn kích hoạt valueChanges
    );

    // Cập nhật formattedPrice
    this.updateFormattedPrice();
  }

  openAddChildPackage(): void {
    // Đóng các modal khác trước khi mở modal mới
    this.showEditMainPackageModal = false;
    this.showEditFeaturePriceModal = false;

    // Reset form for new entry
    this.editingChildPackage = null;
    this.estimatedPrice = 0;
    this.childPackageForm.reset({
      childPackageName: '',
      addedDevices: 0,
      addedEmployees: 0,
      estimatedPrice: 0,
      subscriptionType: SubscriptionType.Both,
      companyTypeID: null,
      packageType: PackageType.Basic,
    });

    // Kích hoạt các trường có thể nhập khi tạo mới
    if (this.childPackageForm.get('addedDevices')) {
      this.childPackageForm.get('addedDevices')?.enable();
    }
    if (this.childPackageForm.get('addedEmployees')) {
      this.childPackageForm.get('addedEmployees')?.enable();
    }

    // Cập nhật formattedPrice
    this.updateFormattedPrice();

    // Mở modal
    this.showCreateChildPackageModal = true;
  }

  openEditChildPackage(childPkg: ChildPackage): void {
    console.log('openEditChildPackage called with:', childPkg);
    // Đóng các modal khác trước khi mở modal mới
    this.showEditMainPackageModal = false;
    this.showEditFeaturePriceModal = false;

    // Đặt editingChildPackage và estimatedPrice
    this.editingChildPackage = { ...childPkg };
    this.estimatedPrice = childPkg.price || 0;

    // Đặt giá trị cho childPackageForm
    try {
      this.childPackageForm.patchValue(
        {
          childPackageName: childPkg.name || '',
          addedDevices: childPkg.deviceCount || 0,
          addedEmployees: childPkg.employeeCount || 0,
          estimatedPrice: childPkg.price || 0,
          subscriptionType: childPkg.subscriptionType || SubscriptionType.Both,
          companyTypeID: childPkg.companyTypeID || null,
          packageType: childPkg.originalSubscription?.packageType || PackageType.Basic,
        },
        { emitEvent: false },
      );

      // Vô hiệu hóa các trường không được phép chỉnh sửa khi update
      // Ghi chú: HTML đã xử lý readonly, đây chỉ là biện pháp bảo đảm thêm
      if (this.childPackageForm.get('addedDevices')) {
        this.childPackageForm.get('addedDevices')?.disable();
      }
      if (this.childPackageForm.get('addedEmployees')) {
        this.childPackageForm.get('addedEmployees')?.disable();
      }
    } catch (error) {
      console.error('Error patching childPackageForm:', error);
      this.childPackageForm.reset({
        childPackageName: '',
        addedDevices: 0,
        addedEmployees: 0,
        estimatedPrice: 0,
        subscriptionType: SubscriptionType.Both,
        companyTypeID: null,
      });
    }

    // Đảm bảo selectedFeature được đặt theo subscriptionType
    this.onSubscriptionTypeChange();

    // Tính lại giá ban đầu và cập nhật formattedPrice
    this.calculateEstimatedPrice();
    this.updateFormattedPrice();

    // Mở modal ngay lập tức
    this.showCreateChildPackageModal = true;
    this.cdr.detectChanges();
  }

  openEditFeaturePrice(feature: FeaturePricing): void {
    this.editingFeaturePrice = feature;
    this.rawPrice = feature.price || 0; // Initialize rawPrice with the feature's price
    this.formattedPriceDisplay = this.formatPrice(this.rawPrice); // Initialize formatted display

    this.featurePriceForm.patchValue({
      featureId: feature.id,
      featureName: feature.featureName,
      price: feature.price,
      subscriptionType: feature.featureType,
    });
    this.showEditFeaturePriceModal = true;
  }

  onPriceInput(event: Event): void {
    const target = event.target as HTMLInputElement;
    let input = target.value;

    // Remove all non-numeric characters
    input = input.replace(/[^\d]/g, '');

    // Convert to number
    this.rawPrice = input ? parseInt(input, 10) : 0;

    // Update the form with the numeric value (for calculations)
    this.featurePriceForm.get('price')?.setValue(this.rawPrice, { emitEvent: false });

    // Format and display
    this.formattedPriceDisplay = this.formatPrice(this.rawPrice);
    target.value = this.formattedPriceDisplay;
  }

  onPriceFocus(event: Event): void {
    const target = event.target as HTMLInputElement;
    // On focus, show the current formatted value, not the raw number
    target.value = this.formattedPriceDisplay;
    target.select(); // Select all text for easy replacement
  }

  onPriceBlur(event: Event): void {
    const target = event.target as HTMLInputElement;
    // On blur, ensure the formatted price is displayed
    this.formattedPriceDisplay = this.formatPrice(this.rawPrice);
    target.value = this.formattedPriceDisplay;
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

  closeModal(): void {
    if (this.showEditMainPackageModal) {
      this.showEditMainPackageModal = false;
      this.editingMainPackage = null;
    }
    if (this.showCreateChildPackageModal) {
      this.showCreateChildPackageModal = false;
      this.editingChildPackage = null;
    }
    if (this.showEditFeaturePriceModal) {
      this.showEditFeaturePriceModal = false;
      this.editingFeaturePrice = null;
    }
    if (this.showDeleteChildPackageModal) {
      this.showDeleteChildPackageModal = false;
      this.packageToDelete = null;
    }

    this.estimatedPrice = 0;
    this.updateFormattedPrice();
    this.cdr.detectChanges(); // Force change detection when closing modal
  }

  selectMainPackage(selectedPkg: MainPackage): void {
    this.mainPackages.forEach((pkg) => (pkg.isCurrent = pkg.id === selectedPkg.id));
  }

  updateFormattedPrice(): void {
    this.formattedPrice = this.formatPrice(this.estimatedPrice);
  }

  onSubmit(): void {
    const selectedCompanyType = this.companyTypeForm.get('companyType')?.value;
    console.log('Selected Company Type:', selectedCompanyType);
  }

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

  filterFeatures(): void {
    console.log('filterFeatures called with term:', this.featureSearchTerm);
    this.isLoading = true; // Set loading state before filtering

    const term = this.featureSearchTerm?.toLowerCase().trim() || '';

    // Simulate a delay to mimic API call (remove this in production if using real API)
    setTimeout(() => {
      // Lọc trực tiếp trên danh sách featurePricingList
      const filtered = this.originalFeaturePricingList.filter((feature) => {
        const matchesSearchTerm = !term || feature.featureName.toLowerCase().includes(term);
        const matchesFeatureType = !this.selectedFeatureType || feature.featureType === this.selectedFeatureType;
        return matchesSearchTerm && matchesFeatureType;
      });

      console.log('Filtered features count:', filtered.length);
      this.featurePricingList = [...filtered];
      this.isLoading = false; // Reset loading state after filtering
      this.cdr.detectChanges(); // Ensure UI updates
    }, 300); // Simulated delay, adjust as needed
  }

  refreshFeatures(): void {
    this.isLoading = true; // Set loading state before refreshing
    this.featureSearchTerm = '';
    this.selectedFeatureType = undefined;

    // Simulate a delay to mimic API call (remove this in production if using real API)
    setTimeout(() => {
      // Phục hồi danh sách gốc
      if (this.originalFeaturePricingList) {
        this.featurePricingList = [...this.originalFeaturePricingList];
      } else {
        this.loadFeaturePricing(true);
      }
      this.isLoading = false; // Reset loading state after refreshing
      this.cdr.detectChanges(); // Ensure UI updates
    }, 300); // Simulated delay, adjust as needed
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

        // Làm mới toàn bộ dữ liệu
        this.loadSubscriptions();
        this.loadFeaturePricing(true);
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
  // Tính giá theo tháng
  getMonthlyPrice(pkg: MainPackage): number {
    return pkg.monthlyPrice; // Luôn trả về monthlyPrice đã được ánh xạ
  }

  // Method to open delete confirmation dialog
  openDeleteChildPackage(childPkg: ChildPackage, event: MouseEvent): void {
    event.stopPropagation();
    this.packageToDelete = childPkg;
    this.showDeleteChildPackageModal = true;
  }

  // Update the deleteChildPackage method to work with the dialog
  deleteChildPackage(): void {
    if (!this.packageToDelete) return;

    this.isLoading = true;
    const sub = this.subscriptionService.deleteSubscription(this.packageToDelete.id).subscribe({
      next: () => {
        this.isLoading = false;
        toast.success(`Đã xóa ${this.packageToDelete?.name}`);
        // Filter out the deleted package immediately for UI responsiveness
        this.childPackages = this.childPackages.filter((c) => c.id !== this.packageToDelete?.id);
        this.closeModal();
      },
      error: (error) => {
        this.isLoading = false;
        console.error('Error deleting child package:', error);
        toast.error('Không thể xóa gói dịch vụ con');
        this.closeModal();
      },
    });
    this.subscriptions.push(sub);
  }
}
