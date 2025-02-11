import { Component, EventEmitter, Input, OnInit, Output } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { CompanyTypeService } from 'src/app/core/services/company-type.service';
import { OrganizationService } from 'src/app/core/services/organization.service';
import { CompanyType } from 'src/app/core/models/company-type.model';
import { Organization } from 'src/app/core/models/organization.model';
import { Guid } from 'guid-typescript';
import { toast } from 'ngx-sonner';

@Component({
  selector: 'app-create-company-dialog',
  template: `
    <div class="fixed inset-0 z-50 flex items-center justify-center bg-background/80 backdrop-blur-sm">
      <div class="w-full max-w-lg animate-fade-in-down rounded-lg border border-border bg-card shadow-lg">
        <div class="p-6">
          <h2 class="mb-4 text-xl font-semibold text-foreground">Create New Company</h2>

          <form [formGroup]="companyForm" (ngSubmit)="onSubmit()" class="space-y-4">
            <!-- Company Name -->
            <div>
              <label for="companyName" class="mb-1 block text-sm font-medium text-foreground">Company Name *</label>
              <input
                type="text"
                id="companyName"
                formControlName="companyName"
                class="w-full rounded-lg border border-border bg-background px-3 py-2 focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
                placeholder="Enter company name" />
              <div
                *ngIf="companyForm.get('companyName')?.touched && companyForm.get('companyName')?.invalid"
                class="mt-1 text-sm text-destructive">
                Company name is required
              </div>
            </div>

            <!-- Organization -->
            <div *ngIf="!organizationId">
              <label for="organization" class="mb-1 block text-sm font-medium text-foreground">Organization *</label>
              <select
                id="organization"
                formControlName="organizationID"
                class="w-full rounded-lg border border-border bg-background px-3 py-2 focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary">
                <option value="">Select organization</option>
                <option *ngFor="let org of organizations" [value]="org.id">
                  {{ org.organizationName }}
                </option>
              </select>
              <div
                *ngIf="companyForm.get('organizationID')?.touched && companyForm.get('organizationID')?.invalid"
                class="mt-1 text-sm text-destructive">
                Organization is required
              </div>
            </div>

            <!-- Company Type -->
            <div>
              <label for="companyType" class="mb-1 block text-sm font-medium text-foreground">Company Type *</label>
              <select
                id="companyType"
                formControlName="companyTypeID"
                class="w-full rounded-lg border border-border bg-background px-3 py-2 focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary">
                <option value="">Select company type</option>
                <option *ngFor="let type of companyTypes" [value]="type.id">
                  {{ type.typeName }}
                </option>
              </select>
              <div
                *ngIf="companyForm.get('companyTypeID')?.touched && companyForm.get('companyTypeID')?.invalid"
                class="mt-1 text-sm text-destructive">
                Company type is required
              </div>
            </div>

            <!-- Location -->
            <div formGroupName="location" class="space-y-4">
              <div class="border-t border-border pt-4">
                <h3 class="text-md mb-4 font-medium text-foreground">Location Details</h3>

                <div class="ml-4 space-y-4">
                  <div>
                    <label for="address" class="mb-1 block text-sm font-medium text-foreground">Address *</label>
                    <input
                      type="text"
                      id="address"
                      formControlName="address"
                      class="w-full rounded-lg border border-border bg-background px-3 py-2 focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
                      placeholder="Enter address" />
                    <div
                      *ngIf="locationForm.get('address')?.touched && locationForm.get('address')?.invalid"
                      class="mt-1 text-sm text-destructive">
                      Address is required
                    </div>
                  </div>

                  <div>
                    <label for="city" class="mb-1 block text-sm font-medium text-foreground">City *</label>
                    <input
                      type="text"
                      id="city"
                      formControlName="city"
                      class="w-full rounded-lg border border-border bg-background px-3 py-2 focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
                      placeholder="Enter city" />
                    <div
                      *ngIf="locationForm.get('city')?.touched && locationForm.get('city')?.invalid"
                      class="mt-1 text-sm text-destructive">
                      City is required
                    </div>
                  </div>

                  <div>
                    <label for="district" class="mb-1 block text-sm font-medium text-foreground">District *</label>
                    <input
                      id="district"
                      type="text"
                      formControlName="district"
                      class="w-full rounded-lg border border-border bg-background px-3 py-2 focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
                      placeholder="Enter district" />
                    <div
                      *ngIf="locationForm.get('district')?.touched && locationForm.get('district')?.invalid"
                      class="mt-1 text-sm text-destructive">
                      District is required
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <div class="flex justify-end space-x-3 border-t border-border pt-4">
              <button
                type="button"
                (click)="onCancel()"
                class="rounded-lg bg-background px-4 py-2 text-muted-foreground transition-colors hover:bg-muted">
                Cancel
              </button>
              <button
                type="submit"
                [disabled]="!companyForm.valid"
                class="rounded-lg bg-primary px-4 py-2 text-primary-foreground transition-colors disabled:opacity-50 hover:bg-primary/90">
                Create
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  `,
})
export class CreateCompanyDialogComponent implements OnInit {
  @Input() organizationId?: Guid;
  @Output() dialogClosed = new EventEmitter<any>();

  companyForm: FormGroup;
  locationForm: FormGroup;
  companyTypes: CompanyType[] = [];
  organizations: Organization[] = [];

  constructor(
    private fb: FormBuilder,
    private companyTypeService: CompanyTypeService,
    private organizationService: OrganizationService,
  ) {
    this.locationForm = this.fb.group({
      address: ['', Validators.required],
      city: ['', Validators.required],
      district: ['', Validators.required],
    });

    this.companyForm = this.fb.group({
      companyName: ['', Validators.required],
      companyTypeID: ['', Validators.required],
      organizationID: ['', this.organizationId ? [] : [Validators.required]],
      location: this.locationForm,
    });
  }

  ngOnInit(): void {
    this.loadCompanyTypes();

    if (this.organizationId) {
      this.companyForm.patchValue({ organizationID: this.organizationId });
    } else {
      this.loadOrganizations();
    }
  }

  loadOrganizations(): void {
    this.organizationService.getOrganizations().subscribe({
      next: (response) => {
        if (response.success) {
          this.organizations = response.data;
        } else {
          toast.error('Failed to load organizations');
        }
      },
      error: () => {
        toast.error('Failed to load organizations');
      },
    });
  }

  loadCompanyTypes(): void {
    this.companyTypeService.getCompanyTypes().subscribe({
      next: (response) => {
        if (response.success) {
          this.companyTypes = response.data;
        } else {
          toast.error('Failed to load company types');
        }
      },
      error: () => {
        toast.error('Failed to load company types');
      },
    });
  }

  onSubmit(): void {
    if (this.companyForm.valid) {
      this.dialogClosed.emit(this.companyForm.value);
    }
  }

  onCancel(): void {
    this.dialogClosed.emit(null);
  }
}
