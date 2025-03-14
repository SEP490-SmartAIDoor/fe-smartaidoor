import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { HttpClientModule } from '@angular/common/http';
import { Subscription } from 'src/app/core/models/subscription.model';
import { PackageType, SubscriptionService, SubscriptionType } from 'src/app/core/services/subscription.service';

@Component({
  selector: 'app-subscription',
  standalone: true,
  imports: [CommonModule, FormsModule, ReactiveFormsModule, HttpClientModule],
  templateUrl: './subscription.component.html',
  styleUrl: './subscription.component.scss'
})
export class SubscriptionComponent implements OnInit {
  parentSubscriptions: Subscription[] = [];
  childSubscriptions: Subscription[] = [];
  filteredParentSubscriptions: Subscription[] = [];
  searchTerm: string = '';
  selectedParent: Subscription | null = null;
  isLoading: boolean = false;
  showChildModal: boolean = false;
  showEditModal: boolean = false;
  subscriptionForm: FormGroup;
  updateForm: FormGroup;
  currentSubscription: Subscription | null = null;
  packageTypes = Object.values(PackageType);
  subscriptionTypes = Object.values(SubscriptionType);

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
      basePrice: [0, [Validators.required, Validators.min(0)]]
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

  selectParent(subscription: Subscription): void {
    this.isLoading = true;
    this.selectedParent = subscription;
    if (!subscription.id) {
      console.error('Subscription ID is undefined');
      this.isLoading = false;
      return;
    }
    this.subscriptionService.getChildSubscriptions(subscription.id).subscribe({
      next: (response) => {
        if (response.success) {
          this.childSubscriptions = response.data;
        } else {
          this.childSubscriptions = [];
        }
        this.isLoading = false;
      },
      error: (error) => {
        console.error('Error loading child subscriptions:', error);
        this.childSubscriptions = [];
        this.isLoading = false;
      }
    });
  }

  filterSubscriptions(): void {
    if (!this.searchTerm.trim()) {
      this.filteredParentSubscriptions = [...this.parentSubscriptions];
      return;
    }
    const term = this.searchTerm.toLowerCase().trim();
    this.filteredParentSubscriptions = this.parentSubscriptions.filter(sub =>
      sub.subscriptionName.toLowerCase().includes(term) ||
      (sub.subscriptionDescription && sub.subscriptionDescription.toLowerCase().includes(term)) ||
      sub.packageType.toLowerCase().includes(term)
    );
  }

  onSearchChange(event: Event): void {
    const input = event.target as HTMLInputElement;
    this.searchTerm = input.value;
    this.filterSubscriptions();
  }

  openCreateChildModal(): void {
    if (!this.selectedParent) return;
    this.currentSubscription = null;
    this.subscriptionForm.reset({
      subscriptionName: '',
      description: '',
      deviceCount: 1,
      basePrice: 0,
      minEmployees: 1,
      maxEmployees: 10,
      packageType: ''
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

  closeModals(): void {
    this.showChildModal = false;
    this.showEditModal = false;
    this.currentSubscription = null;
  }

  createChildSubscription(): void {
    if (this.subscriptionForm.invalid || !this.selectedParent) return;

    const formValue = this.subscriptionForm.value;
    const newSubscription = {
      ...formValue,
      parentSubscriptionId: this.selectedParent.id,
      companyTypeID: this.selectedParent.companyTypeID,
    };

    this.isLoading = true;
    this.subscriptionService.createSubscription(newSubscription).subscribe({
      next: (response) => {
        if (response.success) {
          // Refresh child subscriptions
          this.selectParent(this.selectedParent!);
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
    this.subscriptionService.updateSubscription(updatedSubscription.id, updatedSubscription).subscribe({
      next: (response) => {
        if (response.success) {
          if (this.selectedParent) {
            this.selectParent(this.selectedParent);
          }
          this.closeModals();
        }
        this.loadParentSubscriptions();
        this.isLoading = false;
      },
      error: (error) => {
        console.error('Error updating subscription:', error);
        this.isLoading = false;
      }
    });
  }

  formatPrice(price: number): string {
    return new Intl.NumberFormat('vi-VN', {
      style: 'currency',
      currency: 'VND',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(price);
  }
}