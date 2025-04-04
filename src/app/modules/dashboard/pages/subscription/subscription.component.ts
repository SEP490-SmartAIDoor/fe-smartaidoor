import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
// Keep your Subscription model if it's still relevant, or define simpler ones for fake data
// import { Subscription } from 'src/app/core/models/subscription.model';
// import { PackageType, SubscriptionService, SubscriptionType } from 'src/app/core/services/subscription.service';
import { toast } from 'ngx-sonner'; // Keep if you use it for notifications

// --- FAKE DATA STRUCTURES ---
interface MainPackage {
  id: string;
  name: string;
  icon?: string; // Placeholder for icon if needed
  deviceLimit: number;
  employeeLimit: number;
  monthlyPrice: number;
  yearlyPrice: number;
  isCurrent?: boolean; // To show the radio button selected
}

interface ChildPackage {
  id: string;
  parentId: string; // Link to main package if needed for logic
  name: string;
  description: string; // e.g., "Bổ sung thêm X thiết bị"
  price: number;
}

interface FeaturePrice {
  id: string;
  name: string;
  icon: string; // Icon name (e.g., 'device', 'user', 'cloud', 'mobile')
  price: number;
  createdDate: string; // Format: DD/MM/YYYY
}

@Component({
  selector: 'app-subscription',
  standalone: true,
  imports: [CommonModule, FormsModule, ReactiveFormsModule],
  templateUrl: './subscription.component.html',
  styleUrls: ['./subscription.component.scss'] // Corrected styleUrls
})
export class SubscriptionComponent implements OnInit {

  // --- UI State ---
  activeTab: 'packages' | 'features' = 'packages';
  durationType: 'monthly' | 'yearly' = 'yearly'; // Default to yearly like image 1
  isLoading: boolean = false; // Keep for potential future API calls

  // --- Modal State ---
  showEditMainPackageModal: boolean = false;
  showCreateChildPackageModal: boolean = false;
  showEditFeaturePriceModal: boolean = false;
  editingMainPackage: MainPackage | null = null;
  editingFeaturePrice: FeaturePrice | null = null;
  parentForNewChild: MainPackage | null = null; // Track which main package to add child to

  // --- FAKE DATA ---
  mainPackages: MainPackage[] = [
    { id: 'basic', name: 'BASIC', deviceLimit: 10, employeeLimit: 100, monthlyPrice: 23000000, yearlyPrice: 23000000 * 11, isCurrent: false }, // Assuming 1 month free for yearly
    { id: 'standard', name: 'STANDARD', deviceLimit: 30, employeeLimit: 500, monthlyPrice: 67000000, yearlyPrice: 67000000 * 11, isCurrent: false },
    { id: 'premium', name: 'PREMIUM', deviceLimit: 50, employeeLimit: 1000, monthlyPrice: 112000000, yearlyPrice: 112000000 * 11, isCurrent: true }, // Premium selected in image 1
  ];

  childPackages: ChildPackage[] = [
    { id: 'child1', parentId: 'basic', name: 'BASIC 1', description: 'Bổ sung thêm 10 thiết bị', price: 20000000 },
    { id: 'child2', parentId: 'basic', name: 'BASIC 2', description: 'Bổ sung thêm 50 nhân viên', price: 500000 },
    { id: 'child3', parentId: 'premium', name: 'BASIC 3', description: 'Bổ sung thêm 10 thiết bị\nBổ sung thêm 50 nhân viên', price: 20500000 }, // Multi-line description
  ];

  featurePrices: FeaturePrice[] = [
    { id: 'feat1', name: 'Thiết bị', icon: 'device', price: 2000000, createdDate: '01/01/2025' },
    { id: 'feat2', name: 'Nhân viên', icon: 'user', price: 10000, createdDate: '01/01/2025' },
    { id: 'feat3', name: 'Cloud huấn luyện AI', icon: 'cloud', price: 2000000, createdDate: '01/01/2025' },
    { id: 'feat4', name: 'Bảo trì Mobile App', icon: 'mobile', price: 0, createdDate: '01/01/2025' },
  ];
  filteredFeaturePrices: FeaturePrice[] = []; // For search/filter
  featureSearchTerm: string = '';

  // --- Forms (Keep if needed for modals) ---
  mainPackageForm: FormGroup;
  childPackageForm: FormGroup;
  featurePriceForm: FormGroup;

  constructor(private fb: FormBuilder) {
    // Initialize forms (adjust fields based on modal screenshots)
    this.mainPackageForm = this.fb.group({
      packageName: ['', Validators.required], // Tên gói
      packageType: ['Cơ bản', Validators.required], // Loại gói (Dropdown?)
      deviceCount: [0, [Validators.required, Validators.min(0), Validators.max(100)]],
      employeeCount: [0, [Validators.required, Validators.min(0), Validators.max(1000)]],
      // Add price fields if they are editable in this modal
    });

    this.childPackageForm = this.fb.group({
      childPackageName: ['', Validators.required], // Tên gói
      addedDevices: [0, [Validators.required, Validators.min(0), Validators.max(100)]],
      addedEmployees: [0, [Validators.required, Validators.min(0), Validators.max(1000)]],
      estimatedPrice: [0, Validators.required], // Readonly or calculated?
    });

    this.featurePriceForm = this.fb.group({
      featureName: [{ value: '', disabled: true }], // Readonly Tên chức năng
      price: [0, [Validators.required, Validators.min(0)]], // Nhập đơn giá
    });
  }

  ngOnInit(): void {
    // Initialize filtered data
    this.filteredFeaturePrices = [...this.featurePrices];
  }

  // --- Tab and Toggle Functions ---
  setActiveTab(tab: 'packages' | 'features'): void {
    this.activeTab = tab;
  }

  setDurationType(type: 'monthly' | 'yearly'): void {
    this.durationType = type;
  }

  // --- Modal Open/Close Functions ---
  openEditMainPackage(pkg: MainPackage): void {
    this.editingMainPackage = pkg;
    // --- Pre-fill form based on pkg ---
    this.mainPackageForm.patchValue({
      packageName: pkg.name,
      // packageType: ?? // Map pkg properties to form fields
      deviceCount: pkg.deviceLimit,
      employeeCount: pkg.employeeLimit,
    });
    this.showEditMainPackageModal = true;
  }

  openAddChildPackage(): void {
    // You might need logic to determine the parent if it matters
    // For now, just open the modal
    this.childPackageForm.reset({ // Reset form for new entry
      addedDevices: 0,
      addedEmployees: 0,
      estimatedPrice: 0
    });
    // Optional: Set parentForNewChild if needed
    this.showCreateChildPackageModal = true;
  }

  openEditChildPackage(childPkg: ChildPackage): void {
    // Similar to openEditMainPackage, but for child modal
    // You might need a separate modal/form state for editing children
    console.log("Edit child package:", childPkg.name);
    this.childPackageForm.patchValue({
      childPackageName: childPkg.name,
      // Extract added devices/employees from description or have separate fields
      // estimatedPrice: childPkg.price
    });
    // Use the same modal or a dedicated one? For now, reusing:
    this.showCreateChildPackageModal = true;
  }


  openEditFeaturePrice(feature: FeaturePrice): void {
    this.editingFeaturePrice = feature;
    this.featurePriceForm.patchValue({
      featureName: feature.name,
      price: feature.price
    });
    this.showEditFeaturePriceModal = true;
  }

  closeModal(): void {
    this.showEditMainPackageModal = false;
    this.showCreateChildPackageModal = false;
    this.showEditFeaturePriceModal = false;
    this.editingMainPackage = null;
    this.editingFeaturePrice = null;
    this.parentForNewChild = null; // Reset parent context
  }

  // --- Fake Save/Delete Functions ---
  saveMainPackage(): void {
    if (this.mainPackageForm.invalid || !this.editingMainPackage) return;
    console.log("Saving Main Package:", this.editingMainPackage.name, this.mainPackageForm.value);
    // Add logic here to update the fake mainPackages array
    const index = this.mainPackages.findIndex(p => p.id === this.editingMainPackage!.id);
    if (index > -1) {
      // Update properties based on form values
      this.mainPackages[index].name = this.mainPackageForm.value.packageName;
      this.mainPackages[index].deviceLimit = this.mainPackageForm.value.deviceCount;
      this.mainPackages[index].employeeLimit = this.mainPackageForm.value.employeeCount;
      // Update other fields as needed
    }
    toast.success(`Đã cập nhật ${this.editingMainPackage.name}`);
    this.closeModal();
  }

  createChildPackage(): void {
    if (this.childPackageForm.invalid) return;
    const newId = `child${this.childPackages.length + 1}`;
    const formValue = this.childPackageForm.value;
    console.log("Creating Child Package:", formValue);

    const newChild: ChildPackage = {
      id: newId,
      parentId: this.parentForNewChild?.id || 'unknown', // Assign parent if tracked
      name: formValue.childPackageName,
      description: `Bổ sung ${formValue.addedDevices} thiết bị\nBổ sung ${formValue.addedEmployees} nhân viên`, // Example description
      price: formValue.estimatedPrice // Or recalculate based on devices/employees
    };
    this.childPackages.push(newChild);
    toast.success(`Đã tạo ${newChild.name}`);
    this.closeModal();
  }

  saveChildPackage(): void { // Combine create/update logic maybe?
    if (this.childPackageForm.invalid) return;
    // If editing, find and update. If creating, add new.
    // This example assumes the modal is reused and context determines action
    // For now, let's log it - you'll need logic to determine if it's create or edit
    console.log("Saving/Updating Child Package:", this.childPackageForm.value);
    toast.success(`Đã lưu gói dịch vụ con`);
    this.closeModal();
  }


  deleteChildPackage(childPkg: ChildPackage, event: MouseEvent): void {
    event.stopPropagation(); // Prevent card click if delete icon is inside
    console.log("Deleting Child Package:", childPkg.name);
    if (confirm(`Bạn có chắc chắn muốn xóa ${childPkg.name}?`)) {
      this.childPackages = this.childPackages.filter(c => c.id !== childPkg.id);
      toast.success(`Đã xóa ${childPkg.name}`);
    }
  }

  saveFeaturePrice(): void {
    if (this.featurePriceForm.invalid || !this.editingFeaturePrice) return;
    console.log("Saving Feature Price:", this.editingFeaturePrice.name, this.featurePriceForm.value);
    // Add logic here to update the fake featurePrices array
    const index = this.featurePrices.findIndex(f => f.id === this.editingFeaturePrice!.id);
    if (index > -1) {
      this.featurePrices[index].price = this.featurePriceForm.value.price;
      // Trigger filtering update if necessary
      this.filterFeatures();
    }
    toast.success(`Đã cập nhật giá cho ${this.editingFeaturePrice.name}`);
    this.closeModal();
  }

  // --- Helper Functions ---
  formatPrice(price: number): string {
    // Use 'vi-VN' for Vietnamese Dong formatting
    return price.toLocaleString('vi-VN') + 'đ';
  }

  // --- Feature Price Filtering ---
  filterFeatures(): void {
    const term = this.featureSearchTerm.toLowerCase().trim();
    if (!term) {
      this.filteredFeaturePrices = [...this.featurePrices];
    } else {
      this.filteredFeaturePrices = this.featurePrices.filter(feature =>
        feature.name.toLowerCase().includes(term)
      );
    }
  }

  refreshFeatures(): void {
    console.log("Refreshing feature prices...");
    this.isLoading = true;
    // Simulate API call
    setTimeout(() => {
      this.featureSearchTerm = '';
      // Reload or reset data if needed from a source
      this.filteredFeaturePrices = [...this.featurePrices];
      this.isLoading = false;
      toast.success("Đã làm mới danh sách chức năng");
    }, 500);
  }

  selectMainPackage(selectedPkg: MainPackage): void {
    this.mainPackages.forEach(pkg => pkg.isCurrent = (pkg.id === selectedPkg.id));
    console.log("Selected package:", selectedPkg.name);
    // Add any other logic needed when a package is selected
  }
}