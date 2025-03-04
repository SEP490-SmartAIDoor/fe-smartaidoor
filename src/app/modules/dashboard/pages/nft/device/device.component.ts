import { Component, OnDestroy, OnInit } from '@angular/core';
import { Device, DeviceStatus } from '../../../models/device.model';
import { DeviceManagementService } from 'src/app/core/services/device-management.service';
import { toast } from 'ngx-sonner';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { AbstractControl, FormBuilder, FormGroup, FormsModule, ReactiveFormsModule, ValidationErrors, ValidatorFn, Validators } from '@angular/forms';
import * as _ from 'lodash';
import { AngularSvgIconModule } from 'angular-svg-icon';
import { finalize } from 'rxjs';
import { AssignDeviceBatchRequest } from '../../../models/requests/device-requests.model';
import { DevicePagedRequest, FilterConfig, SortConfig } from '../../../models/requests/device-paged-requests.model';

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
  devices: Device[] = [];
  loading = false;
  isRefreshing = false;
  searchTerm = '';
  pageIndex = 1;
  pageSize = 10;
  totalCount = 0;
  currentPage = 1;
  totalPages = 0;
  orderBy = '';
  debouncedSearch: any;
  deviceForm: FormGroup;
  showCreateModal = false;
  showEditModal = false;
  showDetailsModal = false;
  showAssignmentsModal = false;
  selectedDevice: Device | null = null;
  Math = Math;
  DeviceStatus = DeviceStatus;
  showAssignBatchModal = false;
  assignmentForm: FormGroup;
  availableGates: any[] = [];
  showDeleteModal = false;
  deviceToDelete: string | null = null;
  sortConfig: SortConfig = { column: '', direction: 'asc' };
  filterConfig: FilterConfig = {
    price: { min: null, max: null },
    status: '',
    quantity: { min: null, max: null }
  };
  showFilters = false;

  constructor(private deviceService: DeviceManagementService, private fb: FormBuilder) {
    this.debouncedSearch = _.debounce(() => {
      this.pageIndex = 1;
      this.loadPagedDevices();
    }, 500);
    this.deviceForm = this.fb.group({
      deviceName: ['', Validators.required],
      serialNumber: ['', Validators.required],
      manufacturer: ['', Validators.required],
      model: ['', Validators.required],
      price: [null, [Validators.required, Validators.min(0)]],
      quantity: [null, [Validators.required, Validators.min(1)]],
      manufactureDate: [null, [Validators.required, this.yearValidator()]],
      lastMaintenanceDate: [null, this.yearValidator()],
      status: ['AVAILABLE', Validators.required],
    });
    this.assignmentForm = this.fb.group({
      gateID: [null, Validators.required],
      quantity: [null, [Validators.required, Validators.min(1)]],
      installDate: [null, Validators.required],
    });
  }

  ngOnInit(): void {
    this.loadPagedDevices();
  }

  ngOnDestroy(): void {
    if (this.debouncedSearch) {
      this.debouncedSearch.cancel();
    }
  }

  get installedDevicesCount(): number {
    return this.devices.filter((d) => d.status === DeviceStatus.INSTALLED).length;
  }

  get availableDevicesCount(): number {
    return this.devices.filter((d) => d.status === DeviceStatus.AVAILABLE).length;
  }

  get maintenanceDevicesCount(): number {
    return this.devices.filter((d) => d.status === DeviceStatus.MAINTENANCE).length;
  }

  loadPagedDevices(): void {
    if (this.devices.length > 0) {
      this.isRefreshing = true;
    } else {
      this.loading = true;
    }

    const params: DevicePagedRequest = {
      pageIndex: this.pageIndex,
      pageSize: this.pageSize,
      searchTerm: this.searchTerm
    };

    this.deviceService
      .getPagedDevices(params)
      .pipe(
        finalize(() => {
          this.loading = false;
          this.isRefreshing = false;
        }),
      )
      .subscribe({
        next: (response) => {
          if (response.success) {
            let processedData = [...response.data];
            if (this.filterConfig.price.min !== null) {
              processedData = processedData.filter(d => d.price >= this.filterConfig.price.min!);
            }
            if (this.filterConfig.price.max !== null) {
              processedData = processedData.filter(d => d.price <= this.filterConfig.price.max!);
            }
            if (this.filterConfig.status) {
              processedData = processedData.filter(d => d.status === this.filterConfig.status);
            }
            if (this.filterConfig.quantity.min !== null) {
              processedData = processedData.filter(d => d.totalQuantity >= this.filterConfig.quantity.min!);
            }
            if (this.filterConfig.quantity.max !== null) {
              processedData = processedData.filter(d => d.totalQuantity <= this.filterConfig.quantity.max!);
            }

            if (this.sortConfig.column) {
              processedData.sort((a, b) => {
                const aValue = this.getSortValue(a, this.sortConfig.column);
                const bValue = this.getSortValue(b, this.sortConfig.column);

                if (aValue === bValue) return 0;

                const compareResult = aValue < bValue ? -1 : 1;
                return this.sortConfig.direction === 'asc' ? compareResult : -compareResult;
              });
            }

            this.devices = processedData;
            this.totalCount = processedData.length;
            this.totalPages = Math.ceil(this.totalCount / this.pageSize);
            this.currentPage = this.pageIndex;

            if (!this.isRefreshing) {
              toast.success('Tải danh sách thiết bị thành công');
            }
          }
        },
        error: (error) => {
          console.error('Error loading devices:', error);
          if (typeof error === 'object' && error.message) {
            toast.error(this.translateError(error.message));
          } else if (error.error && error.error.message) {
            toast.error(this.translateError(error.error.message));
          } else {
            toast.error('Đã xảy ra lỗi khi tải danh sách thiết bị');
          }
        },
        complete: () => {
          this.loading = false;
        },
      });
  }

  private getSortValue(device: Device, column: string): any {
    switch (column.toLowerCase()) {
      case 'devicename':
        return device.deviceName.toLowerCase();
      case 'serialnumber':
        return device.serialNumber.toLowerCase();
      case 'model':
        return device.model.toLowerCase();
      case 'price':
        return device.price;
      case 'status':
        return device.status;
      case 'totalquantity':
        return device.totalQuantity;
      default:
        return '';
    }
  }

  toggleSort(column: string): void {
    if (this.sortConfig.column === column) {
      this.sortConfig.direction = this.sortConfig.direction === 'asc' ? 'desc' : 'asc';
    } else {
      this.sortConfig = { column, direction: 'asc' };
    }
    this.loadPagedDevices();
  }

  toggleFilters(): void {
    this.showFilters = !this.showFilters;
  }

  applyFilters(): void {
    if (this.filterConfig.price.max !== null &&
      this.filterConfig.price.min !== null &&
      this.filterConfig.price.max < this.filterConfig.price.min) {
      toast.error('Giá tối đa phải lớn hơn giá tối thiểu');
      return;
    }

    if (this.filterConfig.quantity.max !== null &&
      this.filterConfig.quantity.min !== null &&
      this.filterConfig.quantity.max < this.filterConfig.quantity.min) {
      toast.error('Số lượng tối đa phải lớn hơn số lượng tối thiểu');
      return;
    }

    this.pageIndex = 1;
    this.loadPagedDevices();
  }

  resetFilters(): void {
    this.filterConfig = {
      price: { min: null, max: null },
      status: '',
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

  async loadAvailableGates(): Promise<void> {
    try {
      const response = await this.deviceService.getAvailableGates().toPromise();
      if (response?.success) {
        this.availableGates = response.data.map((gate) => ({
          gateID: gate.gateID,
          gateName: gate.gateName,
          roomNumber: gate.gateAssignments[0]?.roomNumber || 'Chưa gán phòng',
          companyName: gate.gateAssignments[0]?.companyName || 'Chưa gán công ty',
          displayName: `${gate.gateName} (${gate.gateAssignments[0]?.roomNumber || 'Chưa gán phòng'} - ${gate.gateAssignments[0]?.companyName || 'Chưa gán công ty'
            })`,
        }));
      } else {
        toast.error('Không thể tải danh sách cổng khả dụng');
      }
    } catch (error: any) {
      console.error('Error loading available gates:', error);
      if (typeof error === 'object' && error.message) {
        toast.error(error.message);
      } else if (error.error && error.error.message) {
        toast.error(error.error.message);
      } else {
        toast.error('Đã xảy ra lỗi khi tải danh sách cổng khả dụng');
      }
    }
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
    this.showCreateModal = true;
  }

  openEditModal(device: Device): void {
    this.selectedDevice = device;
    this.deviceForm.patchValue({
      deviceName: device.deviceName,
      serialNumber: device.serialNumber,
      manufacturer: device.manufacturer,
      model: device.model,
      price: device.price,
      status: device.status,
      manufactureDate: this.formatDateForInput(device.manufactureDate),
      lastMaintenanceDate: this.formatDateForInput(device.lastMaintenanceDate || null),
      quantity: device.totalQuantity,
    });
    this.showEditModal = true;
  }

  async viewDetails(deviceId: string): Promise<void> {
    try {
      const response = await this.deviceService.getDeviceById(deviceId).toPromise();
      if (response?.success) {
        const deviceData = response.data;
        this.selectedDevice = {
          ...deviceData,
          deviceAssignments: deviceData.deviceAssignments || [],
        };
        this.showDetailsModal = true;
      } else {
        toast.error('Không thể tải thông tin thiết bị');
      }
    } catch (error: any) {
      console.error('Error loading device details:', error);
      if (typeof error === 'object' && error.message) {
        toast.error(error.message);
      } else if (error.error && error.error.message) {
        toast.error(error.error.message);
      } else {
        toast.error('Đã xảy ra lỗi khi tải thông tin thiết bị');
      }
    }
  }

  async viewAssignments(device: Device): Promise<void> {
    try {
      const response = await this.deviceService.getDeviceById(device.deviceID).toPromise();
      if (response?.success) {
        this.selectedDevice = response.data;
        this.showAssignmentsModal = true;
      } else {
        toast.error('Không thể tải thông tin thiết bị');
      }
    } catch (error: any) {
      console.error('Error loading device details:', error);
      if (typeof error === 'object' && error.message) {
        toast.error(error.message);
      } else if (error.error && error.error.message) {
        toast.error(error.error.message);
      } else {
        toast.error('Đã xảy ra lỗi khi tải thông tin thiết bị');
      }
    }
  }

  closeModals(): void {
    this.showCreateModal = false;
    this.showEditModal = false;
    this.showDetailsModal = false;
    this.showDeleteModal = false;
    this.showAssignBatchModal = false;
    this.showAssignmentsModal = false;
    this.selectedDevice = null;
    this.deviceToDelete = null;
    this.deviceForm.reset();
    this.assignmentForm.reset();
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
    this.loadPagedDevices();
  }

  onPageSizeChange(event: Event): void {
    const value = (event.target as HTMLSelectElement).value;
    this.pageSize = Number(value);
    this.pageIndex = 1;
    this.loadPagedDevices();
  }

  // Form Submissions
  onSubmitCreate(): void {
    if (this.deviceForm.invalid) return;

    this.loading = true;
    this.deviceService.createDevice(this.deviceForm.value).subscribe({
      next: (response) => {
        if (response.success) {
          toast.success('Thêm thiết bị thành công');
          this.closeModals();
          this.loadPagedDevices();
        }
      },
      error: (error) => {
        console.error('Error creating device:', error);
        if (typeof error === 'object' && error.message) {
          toast.error(this.translateError(error.message));
        } else if (error.error && error.error.message) {
          toast.error(this.translateError(error.error.message));
        } else {
          toast.error('Đã xảy ra lỗi khi thêm thiết bị');
        }
        this.loading = false;
      },
      complete: () => {
        this.loading = false;
      },
    });
  }

  onSubmitEdit(): void {
    if (this.deviceForm.invalid || !this.selectedDevice) return;
    const formData = this.deviceForm.value;
    const payload = {
      ...formData,
      lastMaintenanceDate: formData.lastMaintenanceDate || null
    };
    this.loading = true;
    this.deviceService.updateDevice(this.selectedDevice.deviceID, payload).subscribe({
      next: (response) => {
        if (response.success) {
          toast.success('Cập nhật thiết bị thành công');
          this.closeModals();
          this.loadPagedDevices();
        }
      },
      error: (error) => {
        console.error('Error updating device:', error);
        if (typeof error === 'object' && error.message) {
          toast.error(this.translateError(error.message));
        } else if (error.error && error.error.message) {
          toast.error(this.translateError(error.error.message));
        } else {
          toast.error('Đã xảy ra lỗi khi cập nhật thiết bị');
        }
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
          toast.success('Xóa thiết bị thành công');
          this.loadPagedDevices();
          this.closeModals();
        }
      },
      error: (error) => {
        console.error('Error deleting device:', error);
        if (typeof error === 'object' && error.message) {
          toast.error(this.translateError(error.message));
        } else if (error.error && error.error.message) {
          toast.error(this.translateError(error.error.message));
        } else {
          toast.error('Đã xảy ra lỗi khi xoá thiết bị');
        }
        this.loading = false;
      },
      complete: () => {
        this.loading = false;
      }
    });
  }

  openAssignBatchModal(device: Device): void {
    this.selectedDevice = device;
    this.showAssignBatchModal = true;

    // Reset form
    this.assignmentForm.reset();
    this.assignmentForm.patchValue({
      quantity: 1, // Default value
    });

    this.loadAvailableGates();

    const availableQuantity = device.totalQuantity - (device.totalAssigned || 0);
    this.assignmentForm
      .get('quantity')
      ?.setValidators([Validators.required, Validators.min(1), Validators.max(availableQuantity)]);
    this.assignmentForm.get('quantity')?.updateValueAndValidity();
  }

  onSubmitAssignment(): void {
    if (this.assignmentForm.invalid || !this.selectedDevice) return;

    const assignment: AssignDeviceBatchRequest = {
      gateID: this.assignmentForm.value.gateID,
      quantity: this.assignmentForm.value.quantity,
      installDate: this.assignmentForm.value.installDate,
    };

    this.loading = true;
    this.deviceService.assignDevicesToGate(this.selectedDevice.deviceID, [assignment]).subscribe({
      next: (response) => {
        if (response.success) {
          toast.success('Cấp phát thiết bị thành công');
          this.closeModals();
          this.loadPagedDevices();
        }
      },
      error: (error) => {
        console.error('Error assigning devices:', error);
        if (typeof error === 'object' && error.message) {
          toast.error(this.translateError(error.message));
        } else if (error.error && error.error.message) {
          toast.error(this.translateError(error.error.message));
        } else {
          toast.error('Đã xảy ra lỗi khi cấp phát thiết bị');
        }
        this.loading = false;
      },
      complete: () => {
        this.loading = false;
      },
    });
  }

  // Helper Method
  private translateError(error: string): string {
    const errorMessages: { [key: string]: string } = {
      'Cannot reduce quantity below number of assigned devices':
        'Không thể giảm số lượng xuống dưới số lượng thiết bị đã cấp phát',
      'Device name is required': 'Tên thiết bị không được để trống',
      'Device name cannot exceed 100 characters': 'Tên thiết bị không được vượt quá 100 ký tự',
      'Device name can only contain letters, numbers, spaces, hyphens, underscores, and dots':
        'Tên thiết bị chỉ được chứa chữ cái, số, dấu cách, gạch ngang, gạch dưới và dấu chấm',
      'Serial number is required': 'Số sê-ri không được để trống',
      'Serial number cannot exceed 50 characters': 'Số sê-ri không được vượt quá 50 ký tự',
      'Serial number can only contain uppercase letters, numbers, and hyphens':
        'Số sê-ri chỉ được chứa chữ in hoa, số và dấu gạch ngang',
      'Manufacture date is required': 'Ngày sản xuất không được để trống',
      'Manufacture date cannot be in the future': 'Ngày sản xuất không được là ngày trong tương lai',
      'Manufacturer is required': 'Nhà sản xuất không được để trống',
      'Manufacturer name cannot exceed 100 characters': 'Tên nhà sản xuất không được vượt quá 100 ký tự',
      'Model is required': 'Model không được để trống',
      'Model cannot exceed 50 characters': 'Model không được vượt quá 50 ký tự',
      'Price must be greater than 0': 'Giá phải lớn hơn 0',
      'Status must be either AVAILABLE, INSTALLED, or MAINTENANCE':
        "Trạng thái phải là 'Có sẵn', 'Đã lắp đặt' hoặc 'Bảo trì'",
      'Device not found': 'Không tìm thấy thiết bị',
      'Error creating device': 'Lỗi khi tạo thiết bị',
      'Error updating device': 'Lỗi khi cập nhật thiết bị',
      'Error deleting device': 'Lỗi khi xóa thiết bị',
      'Error retrieving devices': 'Lỗi khi tải danh sách thiết bị',
      'Only ADMIN can create devices': 'Chỉ ADMIN mới có thể tạo thiết bị',
      'Only ADMIN can update devices': 'Chỉ ADMIN mới có thể cập nhật thiết bị',
      'Cannot delete device that has assigned units': 'Không thể xóa thiết bị đã được cấp phát',
      'Cannot delete device that is installed': 'Không thể xóa thiết bị đã được lắp đặt',
      'Cannot set device to maintenance while it has assigned units':
        'Không thể chuyển thiết bị sang bảo trì khi thiết bị đã được cấp phát',
      'Not enough available devices': 'Không đủ số lượng thiết bị để thực hiện yêu cầu',
      'Only ADMIN can assign devices': 'Chỉ ADMIN mới có thể cấp phát thiết bị',
      'Gate is not active': 'Cổng không trong trạng thái hoạt động',
      'Gate must be assigned to a room before devices can be assigned':
        'Cổng phải được gán vào phòng trước khi cấp phát thiết bị',
      'Gate must belong to a valid company location': 'Cổng phải thuộc về một địa điểm công ty hợp lệ',
      'Device is under maintenance and cannot be installed':
        'Thiết bị đang trong trạng thái bảo trì và không thể lắp đặt',
      'One or more gates not found': 'Không tìm thấy một hoặc nhiều cổng',
      'Install date is required': 'Ngày lắp đặt không được để trống',
      'Last maintenance date cannot be in the future': 'Ngày bảo trì cuối cùng không thể có trong tương lai',
      'Last maintenance date cannot be earlier than manufacture date': 'Ngày bảo trì cuối cùng không thể sớm hơn ngày sản xuất',
      'Year must be 4 digits': 'Năm phải là 4 chữ số',
      'Year cannot exceed 9999': 'Năm không thể vượt quá 9999',
    };

    // Xử lý lỗi có serial number động
    const serialNumberMatch = error.match(/Device with serial number (.+) already exists/);
    if (serialNumberMatch) {
      return `Thiết bị với số sê-ri ${serialNumberMatch[1]} đã tồn tại`;
    }

    // Xử lý lỗi liên quan đến số lượng thiết bị được cấp phát
    const assignedQuantityMatch = error.match(/Cannot reduce quantity below number of assigned devices \((\d+)\)/);
    if (assignedQuantityMatch) {
      return `Không thể giảm số lượng xuống dưới ${assignedQuantityMatch[1]} thiết bị đã cấp phát`;
    }

    // Xử lý lỗi liên quan đến thiết bị bảo trì
    const maintenanceMatch = error.match(/Device (.+) is under maintenance and cannot be installed/);
    if (maintenanceMatch) {
      return `Thiết bị ${maintenanceMatch[1]} đang trong trạng thái bảo trì và không thể lắp đặt`;
    }

    // Xử lý lỗi cổng không hoạt động
    const gateMatch = error.match(/Gate (.+) is not active/);
    if (gateMatch) {
      return `Cổng ${gateMatch[1]} không trong trạng thái hoạt động`;
    }

    // Xử lý lỗi liên quan đến số lượng cổng không đủ
    const gateCapacityMatch = error.match(/Gate (.+) has insufficient capacity\. Available: (\d+)/);
    if (gateCapacityMatch) {
      return `Cổng ${gateCapacityMatch[1]} không đủ chỗ. Chỉ còn ${gateCapacityMatch[2]} thiết bị có thể cấp phát`;
    }

    return errorMessages[error] || error;
  }

  private handleServerErrors(error: any, defaultMessage: string): void {
    console.error('Server error:', error);

    if (error.validationErrors) {
      Object.values(error.validationErrors).forEach((messages: unknown) => {
        if (Array.isArray(messages)) {
          messages.forEach((message: unknown) => {
            if (typeof message === 'string') {
              toast.error(this.translateError(message));
            }
          });
        }
      });
    } else if (error instanceof Error) {
      toast.error(this.translateError(error.message));
    } else if (error.error?.message) {
      toast.error(this.translateError(error.error.message));
    } else {
      toast.error(defaultMessage);
    }
  }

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

      // Validate manufactureDate
      if (control === this.deviceForm?.get('manufactureDate')) {
        if (year < 1900) {
          return { invalidYear: true };
        }
        if (year > currentDate.getFullYear()) {
          return { futureYear: true };
        }
      }

      // Validate lastMaintenanceDate
      if (control === this.deviceForm?.get('lastMaintenanceDate')) {
        const today = new Date();
        const inputDate = new Date(dateValue);

        // Reset time parts for comparison
        today.setHours(0, 0, 0, 0);
        inputDate.setHours(0, 0, 0, 0);

        if (inputDate.getTime() !== today.getTime()) {
          return { invalidMaintenanceDate: true };
        }
      }

      return null;
    };
  }
}