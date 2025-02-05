import { Component, OnDestroy, OnInit } from '@angular/core';
import { Device, DeviceStatus } from '../../../models/device.model';
import { DeviceManagementService } from 'src/app/core/services/device-management.service';
import { toast } from 'ngx-sonner';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { FormBuilder, FormGroup, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import * as _ from 'lodash';
import { AngularSvgIconModule } from 'angular-svg-icon';
import { finalize } from 'rxjs';
import { AssignDeviceBatchRequest } from '../../../models/requests/device-requests.model';

@Component({
  selector: 'app-device',
  standalone: true,
  imports: [CommonModule, RouterModule, ReactiveFormsModule, FormsModule, AngularSvgIconModule],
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
      manufactureDate: [null, Validators.required],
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

    this.deviceService
      .getPagedDevices(this.pageIndex, this.pageSize, this.searchTerm, this.orderBy)
      .pipe(
        finalize(() => {
          this.loading = false;
          this.isRefreshing = false;
        }),
      )
      .subscribe({
        next: (response) => {
          if (response.success) {
            this.devices = response.data;
            this.totalCount = response.totalCount;
            this.totalPages = response.totalPages;
            this.currentPage = response.currentPage;

            if (!this.isRefreshing) {
              toast.success('Tải danh sách thiết bị thành công');
            }
          }
        },
        error: (error) => {
          console.error('Error loading devices:', error);
          toast.error(this.translateError(error.error?.message || 'Đã xảy ra lỗi khi tải danh sách thiết bị'));
        },
        complete: () => {
          this.loading = false;
        },
      });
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
    } catch (error) {
      console.error('Error loading available gates:', error);
      toast.error('Đã xảy ra lỗi khi tải danh sách cổng khả dụng');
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
    } catch (error) {
      console.error('Error loading device details:', error);
      toast.error('Đã xảy ra lỗi khi tải thông tin thiết bị');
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
    } catch (error) {
      console.error('Error loading device details:', error);
      toast.error('Đã xảy ra lỗi khi tải thông tin thiết bị');
    }
  }

  closeModals(): void {
    console.log('Closing modals');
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

  onSort(column: string): void {
    this.orderBy = column;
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
        this.handleServerErrors(error, 'Đã xảy ra lỗi khi thêm thiết bị');
        this.loading = false;
      },
      complete: () => {
        this.loading = false;
      },
    });
  }

  onSubmitEdit(): void {
    if (this.deviceForm.invalid || !this.selectedDevice) return;

    this.loading = true;
    this.deviceService.updateDevice(this.selectedDevice.deviceID, this.deviceForm.value).subscribe({
      next: (response) => {
        if (response.success) {
          toast.success('Cập nhật thiết bị thành công');
          this.closeModals();
          this.loadPagedDevices();
        }
      },
      error: (error) => {
        this.handleServerErrors(error, 'Đã xảy ra lỗi khi cập nhật thiết bị');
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
        this.handleServerErrors(error, 'Đã xảy ra lỗi khi xoá thiết bị');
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
        const errorMessage = error.error?.message;
        if (errorMessage) {
          // Check for specific error cases
          if (errorMessage.includes('Gate') && errorMessage.includes('has insufficient capacity')) {
            const matches = errorMessage.match(/Available: (\d+)/);
            const availableCapacity = matches ? matches[1] : 'unknown';
            toast.error(`Cổng không đủ dung lượng. Số lượng có thể cấp phát: ${availableCapacity}`);
          } else {
            toast.error(this.translateError(errorMessage));
          }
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
}
