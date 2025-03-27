import { Component, OnDestroy, OnInit } from '@angular/core';
import { DeviceManagementService } from 'src/app/core/services/device-management.service';
import { toast } from 'ngx-sonner';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { AbstractControl, FormBuilder, FormGroup, FormsModule, ReactiveFormsModule, ValidationErrors, ValidatorFn, Validators } from '@angular/forms';
import * as _ from 'lodash';
import { AngularSvgIconModule } from 'angular-svg-icon';
import { finalize } from 'rxjs';
import { DevicePagedRequest, FilterConfig, SortConfig } from '../../models/requests/device-paged-requests.model';
import { CreateOrUpdateDeviceRequest } from '../../models/requests/device-requests.model';
import { Device, DeviceStatus } from 'src/app/core/models/device.model';
import { CustomerSubscriptionDisplay, CustomerSubscriptionInfo } from 'src/app/core/models/subscription-response';
import { AssignDeviceToCustomerRequest } from 'src/app/core/models/userdevice-request';
import { DeviceAssignedByAdminResponse, InstallationInfo } from 'src/app/core/models/userdevice-response';

@Component({
  selector: 'app-device',
  standalone: true,
  imports: [
    CommonModule,
    RouterModule,
    ReactiveFormsModule,
    FormsModule,
    AngularSvgIconModule
  ],
  templateUrl: './device.component.html',
  styleUrl: './device.component.scss',
})
export class DeviceComponent implements OnInit, OnDestroy {
  // Device data
  devices: any[] = [];
  allDevices: any[] = [];
  devicesAssignedToCustomers: any[] = [];

  // UI states
  loading = false;
  isRefreshing = false;
  showAssignedDevices = false;

  // Search and pagination
  searchTerm = '';
  pageIndex = 1;
  pageSize = 10;
  totalCount = 0;
  currentPage = 1;
  totalPages = 0;
  orderBy = '';
  debouncedSearch: any;
  filteredDevices: Device[] = [];
  expandedDeviceId: string | null = null;

  // Form controls
  deviceForm: FormGroup;
  assignToCustomerForm: FormGroup;

  // Modal states
  showCreateModal = false;
  showEditModal = false;
  showDetailsModal = false;
  showDeleteModal = false;
  showAssignToCustomerModal = false;
  showUnassignFromCustomerModal = false;
  showInstallationDatesModal = false;

  // Selected data
  selectedDevice: any = null;
  deviceToDelete: string | null = null;

  // Configuration
  sortConfig: SortConfig = { column: '', direction: 'asc' };
  filterConfig: FilterConfig = {
    status: '',
    model: '',
    quantity: { min: null, max: null }
  };
  showFilters = false;

  // Other
  DeviceStatus = DeviceStatus;
  Math = Math;
  customers: any[] = [];

  constructor(private deviceService: DeviceManagementService, private fb: FormBuilder) {
    this.debouncedSearch = _.debounce(() => {
      this.pageIndex = 1;
      this.loadPagedDevices();
    }, 500);

    // Device creation/edit form
    this.deviceForm = this.fb.group({
      deviceName: ['', Validators.required],
      serialNumber: ['', Validators.required],
      manufacturer: ['', Validators.required],
      model: ['', Validators.required],
      quantity: [null, [Validators.required, Validators.min(1)]],
      manufactureDate: [null, [Validators.required, this.yearValidator()]],
      status: ['AVAILABLE', Validators.required],
    });

    // Assign to customer form
    this.assignToCustomerForm = this.fb.group({
      customerId: ['', Validators.required],
      quantity: [1, [Validators.required, Validators.min(1)]]
    });
  }

  ngOnInit(): void {
    this.loadAllDevices();
  }

  ngOnDestroy(): void {
    if (this.debouncedSearch) {
      this.debouncedSearch.cancel();
    }
  }

  getAssignedQuantity(device: any): number {
    return device.totalAssigned || 0;
  }

  getSelectedCustomer(): CustomerSubscriptionDisplay | null {
    const selectedValue = this.assignToCustomerForm.get('customerId')?.value;
    if (!selectedValue) return null;

    return this.customers.find(c =>
      c.originalData.companyID === selectedValue
    ) || null;
  }

  getMaxAssignableQuantity(): number {
    const selectedCustomer = this.getSelectedCustomer();
    if (!selectedCustomer || !this.selectedDevice) return 0;

    if (this.selectedDevice.companyID &&
      this.selectedDevice.companyID !== selectedCustomer.originalData.companyID) {
      return 0;
    }

    const deviceAvailable = this.selectedDevice.totalQuantity - this.getAssignedQuantity(this.selectedDevice);
    const companyRemaining = selectedCustomer.remainingDevices;

    return Math.min(deviceAvailable, companyRemaining);
  }

  canAssignToCustomer(): boolean {
    const selectedCustomer = this.getSelectedCustomer();
    const selectedDevice = this.selectedDevice;

    if (!selectedCustomer || !selectedDevice) return false;

    if (selectedDevice.companyID &&
      selectedDevice.companyID !== selectedCustomer.originalData.companyID) {
      return false;
    }

    const remainingDevices = selectedCustomer.remainingDevices ?? 0;
    const totalQuantity = selectedDevice.totalQuantity ?? 0;

    return remainingDevices > 0 && totalQuantity > 0;
  }

  onCustomerSelected(): void {
    const selectedCustomer = this.getSelectedCustomer();
    if (!selectedCustomer) return;

    const maxQuantity = this.getMaxAssignableQuantity();
    this.assignToCustomerForm.get('quantity')?.setValidators([
      Validators.required,
      Validators.min(1),
      Validators.max(maxQuantity)
    ]);
    this.assignToCustomerForm.get('quantity')?.updateValueAndValidity();

    if (!this.assignToCustomerForm.get('quantity')?.value ||
      this.assignToCustomerForm.get('quantity')?.value > maxQuantity) {
      this.assignToCustomerForm.get('quantity')?.setValue(maxQuantity > 0 ? 1 : 0);
    }
  }

  initializeFormValueChanges(): void {
    this.assignToCustomerForm.get('customerId')?.valueChanges.subscribe(() => {
      this.onCustomerSelected();
    });
  }

  openAssignToCustomerModal(device: Device): void {
    this.selectedDevice = device;
    this.assignToCustomerForm.reset();
    this.assignToCustomerForm.patchValue({
      quantity: 1
    });
    this.showAssignToCustomerModal = true;
    this.loadCustomers();
    this.initializeFormValueChanges();
  }

  hasCompanyMismatch(): boolean {
    const selectedCustomer = this.getSelectedCustomer();
    return !!(this.selectedDevice?.companyID &&
      selectedCustomer &&
      this.selectedDevice.companyID !== selectedCustomer.originalData.companyID);
  }

  getDeviceCompanyName(): string {
    if (!this.selectedDevice?.companyName) {
      return this.selectedDevice?.companyID ? 'khác' : '';
    }
    return this.selectedDevice.companyName;
  }

  get installedDevicesCount(): number {
    return this.devices.filter(d => d.status === DeviceStatus.INSTALLED).length;
  }

  get availableDevicesCount(): number {
    return this.devices.filter(d => d.status === DeviceStatus.AVAILABLE).length;
  }

  get maintenanceDevicesCount(): number {
    return this.devices.filter(d => d.status === DeviceStatus.MAINTENANCE).length;
  }

  openInstallationDatesModal(device: any): void {
    this.selectedDevice = device;
    this.showInstallationDatesModal = true;
  }

  closeInstallationDatesModal(): void {
    this.showInstallationDatesModal = false;
    this.selectedDevice = null;
  }

  toggleInstallationDatesView(deviceId: string): void {
    if (this.expandedDeviceId === deviceId) {
      this.expandedDeviceId = null;
    } else {
      this.expandedDeviceId = deviceId;
    }
  }

  loadAllDevices(): void {
    this.loading = true;
    this.showAssignedDevices = false;

    const params: DevicePagedRequest = {
      pageIndex: 1,
      pageSize: 1000,
      searchTerm: ''
    };

    this.deviceService.getPagedDevices(params)
      .pipe(finalize(() => {
        this.loading = false;
      }))
      .subscribe({
        next: (response) => {
          if (response.success) {
            this.allDevices = response.data.map(device => ({
              ...device,
              deviceAssignments: device.deviceAssignments || [],
              totalAssigned: device.totalAssigned || 0
            }));
            this.totalCount = response.totalCount;
            this.applyClientSideFiltering();
            if (!this.isRefreshing) {
              toast.success('Tải danh sách thiết bị thành công');
            }
          } else {
            toast.error(response.message || 'Lỗi khi tải danh sách thiết bị');
          }
        },
        error: (error) => {
          console.error('Error loading devices:', error);
          this.handleErrorMessages(error);
        }
      });
  }

  applyClientSideFiltering(): void {
    if (!this.allDevices?.length) return;

    let filtered = [...this.allDevices];

    if (this.searchTerm) {
      const searchLower = this.searchTerm.toLowerCase();
      filtered = filtered.filter(device =>
        device.deviceName?.toLowerCase().includes(searchLower) ||
        device.serialNumber?.toLowerCase().includes(searchLower) ||
        device.model?.toLowerCase().includes(searchLower) ||
        device.manufacturer?.toLowerCase().includes(searchLower)
      );
    }

    if (this.filterConfig.status) {
      filtered = filtered.filter(device => device.status === this.filterConfig.status);
    }

    if (this.filterConfig.model) {
      const modelLower = this.filterConfig.model.toLowerCase();
      filtered = filtered.filter(device => device.model?.toLowerCase().includes(modelLower));
    }

    if (this.filterConfig.quantity && this.filterConfig.quantity.min !== null) {
      filtered = filtered.filter(device => device.totalQuantity >= (this.filterConfig.quantity?.min || 0));
    }

    if (this.filterConfig.quantity && this.filterConfig.quantity.max !== null) {
      filtered = filtered.filter(device => device.totalQuantity <= (this.filterConfig.quantity?.max || Infinity));
    }

    if (this.sortConfig.column) {
      filtered.sort((a, b) => {
        const aValue = this.getSortValue(a, this.sortConfig.column);
        const bValue = this.getSortValue(b, this.sortConfig.column);

        if (aValue === bValue) return 0;

        const compareResult = aValue < bValue ? -1 : 1;
        return this.sortConfig.direction === 'asc' ? compareResult : -compareResult;
      });
    }

    this.totalCount = filtered.length;
    this.totalPages = Math.ceil(this.totalCount / this.pageSize);

    const startIndex = (this.pageIndex - 1) * this.pageSize;
    this.devices = filtered.slice(startIndex, startIndex + this.pageSize);
  }

  loadPagedDevices(): void {
    this.isRefreshing = this.devices.length > 0;
    if (!this.isRefreshing) {
      this.loading = true;
    }

    this.showAssignedDevices = false;
    this.applyClientSideFiltering();
    this.isRefreshing = false;
    this.loading = false;
  }

  loadAssignedDevicesToCustomers(): void {
    if (this.devicesAssignedToCustomers.length > 0) {
      this.isRefreshing = true;
    } else {
      this.loading = true;
    }

    this.showAssignedDevices = true;

    this.deviceService.getDevicesAssignedToCustomer()
      .pipe(finalize(() => {
        this.loading = false;
        this.isRefreshing = false;
      }))
      .subscribe({
        next: (response) => {
          if (response.success) {
            this.devicesAssignedToCustomers = response.data.map((device: DeviceAssignedByAdminResponse) => ({
              ...device,
              assignedQuantity: device.totalAssigned || 0,
              totalAssigned: device.totalQuantity || 0,
              installationDates: device.installationDates?.map((installation: InstallationInfo) => ({
                ...installation,
                startDate: installation.startDate ? new Date(installation.startDate) : null
              })) || []
            }));

            this.totalCount = this.devicesAssignedToCustomers.length;
            this.totalPages = Math.ceil(this.totalCount / this.pageSize);
            this.currentPage = this.pageIndex;

            const startIndex = (this.pageIndex - 1) * this.pageSize;
            this.devicesAssignedToCustomers = this.devicesAssignedToCustomers.slice(
              startIndex,
              startIndex + this.pageSize
            );

            if (!this.isRefreshing) {
              toast.success('Tải danh sách thiết bị đã phân công thành công');
            }
          } else {
            toast.error(response.message || 'Lỗi khi tải danh sách thiết bị đã phân công');
          }
        },
        error: (error) => {
          console.error('Error loading assigned devices:', error);
          this.handleErrorMessages(error);
        }
      });
  }

  private getSortValue(device: Device, column: string): any {
    if (!device) return '';

    switch (column.toLowerCase()) {
      case 'devicename':
        return (device.deviceName || '').toLowerCase();
      case 'serialnumber':
        return (device.serialNumber || '').toLowerCase();
      case 'model':
        return (device.model || '').toLowerCase();
      case 'status':
        return device.status || '';
      case 'totalquantity':
        return device.totalQuantity || 0;
      default:
        return '';
    }
  }

  toggleDeviceView(showAssigned: boolean): void {
    if (this.showAssignedDevices !== showAssigned) {
      if (showAssigned) {
        this.loadAssignedDevicesToCustomers();
      } else {
        this.loadAllDevices();
      }
    }
  }

  refreshData(): void {
    if (this.showAssignedDevices) {
      this.loadAssignedDevicesToCustomers();
    } else {
      this.loadAllDevices();
    }
    this.loadCustomers();
  }

  loadCustomers(): void {
    this.deviceService.getCustomersWithActiveSubscription().subscribe({
      next: (response) => {
        if (response.success && response.data) {
          this.customers = response.data.map((customer: CustomerSubscriptionInfo) => {
            const devicesLimit = customer.totalDevicesLimit || 0;
            const devicesUsed = customer.currentAssignedDevices || 0;
            const remaining = Math.max(0, devicesLimit - devicesUsed);

            return {
              id: customer.userID,
              name: customer.personName,
              email: customer.email,
              organization: customer.organizationName,
              company: customer.companyName,
              companyId: customer.companyID,
              devicesLimit: devicesLimit,
              devicesUsed: devicesUsed,
              remainingDevices: remaining,
              originalData: customer
            };
          });
        }
      },
      error: (error) => {
        console.error('Error loading customers:', error);
        this.handleErrorMessages(error);
      }
    });
  }

  toggleSort(column: string): void {
    if (this.sortConfig.column === column) {
      this.sortConfig.direction = this.sortConfig.direction === 'asc' ? 'desc' : 'asc';
    } else {
      this.sortConfig = { column, direction: 'asc' };
    }

    this.pageIndex = 1;
    this.loadPagedDevices();
  }

  toggleFilters(): void {
    this.showFilters = !this.showFilters;
  }

  applyFilters(): void {
    if (this.filterConfig.quantity &&
      this.filterConfig.quantity.max !== null &&
      this.filterConfig.quantity.min !== null &&
      this.filterConfig.quantity.max < this.filterConfig.quantity.min) {
      toast.error('Số lượng tối đa phải lớn hơn số lượng tối thiểu');
      return;
    }

    this.pageIndex = 1;
    this.applyClientSideFiltering();
  }

  resetFilters(): void {
    this.filterConfig = {
      status: '',
      model: '',
      quantity: { min: null, max: null }
    };
    this.pageIndex = 1;
    this.loadPagedDevices();
  }

  getSortIcon(column: string): string {
    if (this.sortConfig.column !== column) {
      return 'assets/icons/heroicons/outline/bars-arrow-up.svg';
    }
    return this.sortConfig.direction === 'asc'
      ? 'assets/icons/heroicons/outline/arrow-up.svg'
      : 'assets/icons/heroicons/outline/arrow-down.svg';
  }

  getStatusText(status: DeviceStatus): string {
    switch (status) {
      case DeviceStatus.AVAILABLE:
        return 'Có sẵn';
      case DeviceStatus.INSTALLED:
        return 'Đã lắp đặt';
      case DeviceStatus.MAINTENANCE:
        return 'Đang bảo trì';
      default:
        return 'Không xác định';
    }
  }

  getStatusClass(status: DeviceStatus): string {
    switch (status) {
      case DeviceStatus.AVAILABLE:
        return 'inline-flex items-center gap-1 px-2 py-1 text-xs font-medium rounded-full bg-emerald-50 text-emerald-600 whitespace-nowrap';
      case DeviceStatus.INSTALLED:
        return 'inline-flex items-center gap-1 px-2 py-1 text-xs font-medium rounded-full bg-blue-50 text-blue-600 whitespace-nowrap';
      case DeviceStatus.MAINTENANCE:
        return 'inline-flex items-center gap-1 px-2 py-1 text-xs font-medium rounded-full bg-yellow-50 text-yellow-600 whitespace-nowrap';
      default:
        return 'inline-flex items-center gap-1 px-2 py-1 text-xs font-medium rounded-full bg-gray-50 text-gray-600 whitespace-nowrap';
    }
  }

  // Modal Operations
  openCreateModal(): void {
    this.deviceForm.reset();
    this.deviceForm.patchValue({
      status: 'AVAILABLE'
    });
    this.showCreateModal = true;
  }

  openEditModal(device: Device): void {
    this.selectedDevice = device;
    this.deviceForm.patchValue({
      deviceName: device.deviceName,
      serialNumber: device.serialNumber,
      manufacturer: device.manufacturer,
      model: device.model,
      status: device.status,
      manufactureDate: this.formatDateForInput(device.manufactureDate),
      quantity: device.totalQuantity,
    });
    this.showEditModal = true;
  }

  async viewDetails(deviceId: string): Promise<void> {
    try {
      const response = await this.deviceService.getDeviceById(deviceId).toPromise();
      if (response?.success) {
        this.selectedDevice = response.data;
        this.showDetailsModal = true;
      } else {
        toast.error(response?.message || 'Không thể tải thông tin thiết bị');
      }
    } catch (error) {
      console.error('Error loading device details:', error);
      this.handleErrorMessages(error);
    }
  }

  getRemainingAfterUnassign(): number {
    if (!this.selectedDevice || !this.assignToCustomerForm.get('quantity')?.value) return 0;
    const currentAssigned = this.selectedDevice.totalAssigned || 0;
    const unassignQuantity = this.assignToCustomerForm.get('quantity')?.value || 0;
    return Math.max(0, currentAssigned - unassignQuantity);
  }

  openUnassignFromCustomerModal(deviceId: string, customerId: string): void {
    const device = this.devicesAssignedToCustomers.find(d => d.deviceId === deviceId);
    if (device) {
      const actualAssigned = device.totalQuantity;
      this.selectedDevice = {
        deviceID: device.deviceId,
        deviceName: device.deviceName,
        serialNumber: device.serialNumber,
        model: device.model,
        totalQuantity: device.totalQuantity,
        status: DeviceStatus.AVAILABLE,
        totalAssigned: actualAssigned,
        deviceAssignments: [],
        manufactureDate: new Date(),
        manufacturer: '',
      };

      this.assignToCustomerForm.patchValue({
        customerId: customerId,
        quantity: 1
      });

      this.assignToCustomerForm.get('quantity')?.setValidators([
        Validators.required,
        Validators.min(1),
        Validators.max(device.actualAssigned)
      ]);
      this.assignToCustomerForm.get('quantity')?.updateValueAndValidity();

      this.showUnassignFromCustomerModal = true;
    } else {
      toast.error('Không tìm thấy thông tin thiết bị');
    }
  }

  closeModals(): void {
    this.showCreateModal = false;
    this.showEditModal = false;
    this.showDetailsModal = false;
    this.showDeleteModal = false;
    this.showAssignToCustomerModal = false;
    this.showUnassignFromCustomerModal = false;
    this.selectedDevice = null;
    this.deviceToDelete = null;
    this.deviceForm.reset();
    this.assignToCustomerForm.reset();
  }

  // Search and Pagination
  onSearch(event: Event): void {
    const value = (event.target as HTMLInputElement).value;
    this.searchTerm = value;
    this.debouncedSearch();
  }

  onPageChange(event: Event): void {
    const value = (event.target as HTMLSelectElement).value;
    this.pageIndex = Number(value);

    if (this.showAssignedDevices) {
      this.loadAssignedDevicesToCustomers();
    } else {
      this.loadPagedDevices();
    }
  }

  onPageSizeChange(event: Event): void {
    const value = (event.target as HTMLSelectElement).value;
    this.pageSize = Number(value);
    this.pageIndex = 1;

    if (this.showAssignedDevices) {
      this.loadAssignedDevicesToCustomers();
    } else {
      this.loadPagedDevices();
    }
  }

  // Form Submissions
  onSubmitCreate(): void {
    if (this.deviceForm.invalid) return;

    this.loading = true;
    const request: CreateOrUpdateDeviceRequest = {
      deviceName: this.deviceForm.value.deviceName,
      serialNumber: this.deviceForm.value.serialNumber,
      manufacturer: this.deviceForm.value.manufacturer,
      model: this.deviceForm.value.model,
      quantity: this.deviceForm.value.quantity,
      manufactureDate: this.deviceForm.value.manufactureDate,
      status: this.deviceForm.value.status
    };

    this.deviceService.createDevice(request).subscribe({
      next: (response) => {
        if (response.success) {
          toast.success('Thêm thiết bị thành công');
          this.closeModals();
          this.loadAllDevices();
        } else {
          toast.error(response.message || 'Lỗi khi thêm thiết bị');
        }
      },
      error: (error) => {
        console.error('Error creating device:', error);
        this.handleErrorMessages(error);
        this.loading = false;
      },
      complete: () => {
        this.loading = false;
      },
    });
  }

  onSubmitEdit(): void {
    if (this.deviceForm.invalid || !this.selectedDevice) return;

    const request: CreateOrUpdateDeviceRequest = {
      deviceName: this.deviceForm.value.deviceName,
      serialNumber: this.deviceForm.value.serialNumber,
      manufacturer: this.deviceForm.value.manufacturer,
      model: this.deviceForm.value.model,
      quantity: this.deviceForm.value.quantity,
      manufactureDate: this.deviceForm.value.manufactureDate,
      status: this.deviceForm.value.status
    };

    this.loading = true;
    this.deviceService.updateDevice(this.selectedDevice.deviceID, request).subscribe({
      next: (response) => {
        if (response.success) {
          toast.success('Cập nhật thiết bị thành công');
          this.closeModals();
          this.loadAllDevices();
        } else {
          toast.error(response.message || 'Lỗi khi cập nhật thiết bị');
        }
      },
      error: (error) => {
        console.error('Error updating device:', error);
        this.handleErrorMessages(error);
        this.loading = false;
      },
      complete: () => {
        this.loading = false;
      },
    });
  }

  deleteDevice(id: string): void {
    this.deviceToDelete = id;
    this.showDeleteModal = true;
  }

  confirmDelete(): void {
    if (!this.deviceToDelete) return;

    this.loading = true;
    this.deviceService.deleteDevice(this.deviceToDelete).subscribe({
      next: (response) => {
        if (response.success) {
          toast.success(response.message || 'Xóa thiết bị thành công');
          this.closeModals();

          this.loadAllDevices();
          if (this.showAssignedDevices) {
            this.loadAssignedDevicesToCustomers();
          }
        } else {
          toast.error(response.message || 'Lỗi khi xóa thiết bị');
        }
      },
      error: (error) => {
        console.error('Error deleting device:', error);
        this.handleErrorMessages(error);
        this.loading = false;
      },
      complete: () => {
        this.loading = false;
      }
    });
  }

  onSubmitAssignToCustomer(): void {
    if (this.assignToCustomerForm.invalid || !this.selectedDevice) return;

    const selectedCustomer = this.getSelectedCustomer();
    if (!selectedCustomer) {
      toast.error('Vui lòng chọn khách hàng');
      return;
    }

    const quantity = this.assignToCustomerForm.value.quantity;
    const requests: AssignDeviceToCustomerRequest[] = [{
      deviceId: this.selectedDevice.deviceID,
      customerId: selectedCustomer.originalData.userID,
      companyId: selectedCustomer.originalData.companyID,
      quantity: quantity
    }];

    this.loading = true;
    this.deviceService.assignDevicesToCustomer(requests).subscribe({
      next: (response) => {
        if (response.success) {
          toast.success('Phân công thiết bị cho khách hàng thành công');
          this.closeModals();

          this.loadAllDevices();
          this.loadAssignedDevicesToCustomers();
          this.loadCustomers();
        } else {
          toast.error(response.message || 'Lỗi khi phân công thiết bị cho khách hàng');
        }
      },
      error: (error) => {
        console.error('Error assigning device to customer:', error);
        this.handleErrorMessages(error);
        this.loading = false;
      },
      complete: () => {
        this.loading = false;
      }
    });
  }

  onSubmitUnassignFromCustomer(): void {
    if (this.assignToCustomerForm.invalid || !this.selectedDevice) return;

    const request = {
      userID: this.assignToCustomerForm.value.customerId,
      deviceId: this.selectedDevice.deviceID,
      quantity: this.assignToCustomerForm.value.quantity
    };

    this.loading = true;
    this.deviceService.unassignDeviceFromCustomer(request).subscribe({
      next: (response) => {
        if (response.success) {
          toast.success('Gỡ bỏ thiết bị khỏi khách hàng thành công');
          this.closeModals();
          this.allDevices = [];
          this.devices = [];
          this.devicesAssignedToCustomers = [];
          setTimeout(() => {
            this.loadAllDevices();
            if (this.showAssignedDevices) {
              this.loadAssignedDevicesToCustomers();
            }
            this.loadCustomers();
            this.loading = false;
          }, 300);
        } else {
          toast.error(response.message || 'Lỗi khi gỡ bỏ thiết bị');
          this.loading = false;
        }
      },
      error: (error) => {
        console.error('Error unassigning device from customer:', error);
        this.handleErrorMessages(error);
        this.loading = false;
      }
    });
  }

  // Helper methods
  private formatDateForInput(dateValue: string | Date | null | undefined): string {
    if (!dateValue) return '';
    let date: Date;

    if (typeof dateValue === 'string') {
      date = new Date(dateValue);
    } else {
      date = dateValue;
    }

    if (isNaN(date.getTime())) {
      return '';
    }

    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');

    return `${year}-${month}-${day}`;
  }

  private yearValidator(): ValidatorFn {
    return (control: AbstractControl): ValidationErrors | null => {
      const dateValue = control.value;

      if (!dateValue) return null;

      const date = new Date(dateValue);
      const year = date.getFullYear();
      const currentDate = new Date();

      if (year < 1900) {
        return { invalidYear: true };
      }
      if (year > currentDate.getFullYear()) {
        return { futureYear: true };
      }

      return null;
    };
  }

  private handleErrorMessages(error: any): void {
    if (error.validationErrors) {
      Object.values(error.validationErrors).forEach((messages: any) => {
        if (Array.isArray(messages)) {
          messages.forEach(message => {
            toast.error(message);
          });
        }
      });
    } else if (error.error && error.error.message) {
      toast.error(error.error.message);
    } else if (error.message) {
      toast.error(error.message);
    } else if (typeof error === 'string') {
      toast.error(error);
    } else {
      toast.error('Đã xảy ra lỗi. Vui lòng thử lại sau.');
    }
  }
}