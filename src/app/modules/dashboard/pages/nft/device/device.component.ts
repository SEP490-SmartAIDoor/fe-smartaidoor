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
        return 'px-2 py-1 text-sm rounded-full bg-green-100 text-green-800';
      case DeviceStatus.INSTALLED:
        return 'px-2 py-1 text-sm rounded-full bg-blue-100 text-blue-800';
      case DeviceStatus.MAINTENANCE:
        return 'px-2 py-1 text-sm rounded-full bg-yellow-100 text-yellow-800';
      default:
        return 'px-2 py-1 text-sm rounded-full bg-gray-100 text-gray-800';
    }
  }

  // Modal Operations
  openCreateModal(): void {
    this.deviceForm.reset();
    this.showCreateModal = true;
  }

  openEditModal(device: Device): void {
    this.selectedDevice = device;
    this.deviceForm.patchValue(device);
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
    this.showCreateModal = false;
    this.showEditModal = false;
    this.showDetailsModal = false;
    this.showAssignBatchModal = false;
    this.showAssignmentsModal = false;
    this.selectedDevice = null;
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
    if (confirm('Bạn có chắc chắn muốn xóa thiết bị này không?')) {
      this.deviceService.deleteDevice(id).subscribe({
        next: (response) => {
          if (response.success) {
            toast.success('Xóa thiết bị thành công');
            this.loadPagedDevices();
          }
        },
        error: (error) => {
          this.handleServerErrors(error, 'Đã xảy ra lỗi khi xoá thiết bị');
        },
      });
    }
  }

  openAssignBatchModal(device: Device): void {
    this.selectedDevice = device;
    this.showAssignBatchModal = true;
    // this.loadAvailableGates();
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
        this.handleServerErrors(error, 'Đã xảy ra lỗi khi cấp phát thiết bị');
      },
      complete: () => {
        this.loading = false;
      },
    });
  }

  // Helper Method
  private translateError(error: string): string {
    const errorMessages: { [key: string]: string } = {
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
      'Device with serial number already exists': 'Thiết bị với số sê-ri này đã tồn tại',
    };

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
}
