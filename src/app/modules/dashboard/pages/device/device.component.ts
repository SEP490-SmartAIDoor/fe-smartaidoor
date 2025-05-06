import { Component, OnDestroy, OnInit } from '@angular/core';
import { DeviceManagementService } from 'src/app/core/services/device-management.service';
import { toast } from 'ngx-sonner';
import { CommonModule, DatePipe } from '@angular/common';
import { RouterModule } from '@angular/router';
import {
  AbstractControl,
  FormArray,
  FormBuilder,
  FormGroup,
  FormsModule,
  ReactiveFormsModule,
  ValidationErrors,
  ValidatorFn,
  Validators,
} from '@angular/forms';
import * as _ from 'lodash';
import { AngularSvgIconModule } from 'angular-svg-icon';
import { Observable, finalize, of } from 'rxjs';
import { DevicePagedRequest, FilterConfig, SortConfig } from '../../models/requests/device-paged-requests.model';
import { CreateOrUpdateDeviceRequest } from '../../models/requests/device-requests.model';
import { Device, DeviceStatus } from 'src/app/core/models/device.model';
import { DeviceAssignment } from '../../models/device-assigment.model';
import { InstallationInfo } from 'src/app/core/models/userdevice-response';
import { DomSanitizer, SafeResourceUrl } from '@angular/platform-browser';
import { HttpClient } from '@angular/common/http';
import * as L from 'leaflet';
import { Vietnamese } from 'flatpickr/dist/l10n/vn';
import { FlatpickrDirective, provideFlatpickrDefaults } from 'angularx-flatpickr';

@Component({
  selector: 'app-device',
  standalone: true,
  imports: [CommonModule, RouterModule, ReactiveFormsModule, FormsModule, AngularSvgIconModule, FlatpickrDirective],
  templateUrl: './device.component.html',
  styleUrl: './device.component.scss',
  providers: [
    DatePipe,
    provideFlatpickrDefaults({
      dateFormat: 'Y-m-d',
      altInput: true,
      altFormat: 'd/m/Y',
      convertModelValue: true,
      locale: Vietnamese,
    }),
  ],
})
export class DeviceComponent implements OnInit, OnDestroy {
  // Device data
  devices: Device[] = [];
  allDevices: Device[] = [];
  deviceForms: FormGroup[] = [];

  // UI states
  loading = false;
  isRefreshing = false;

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
  createDeviceForm: FormGroup;
  devicesFormArray: FormArray;

  // Modal states
  showCreateModal = false;
  showEditModal = false;
  showDetailsModal = false;
  showDeleteModal = false;

  // Selected data
  selectedDevice: Device | null = null;
  deviceToDelete: string | null = null;

  // Tab tracking for device details
  activeDetailsTab: 'details' | 'location' | 'history' | 'config' = 'details';

  // Configuration
  sortConfig: SortConfig = { column: '', direction: 'asc' };
  filterConfig: FilterConfig = {
    status: '',
    model: '',
    code: '',
    serialNumber: '',
    city: '',
    district: '',
    address: '',
  };
  showFilters = false;

  // Other
  DeviceStatus = DeviceStatus;
  Math = Math;
  isEdittingInstalledDevice: boolean = false;
  isEdittingPendingInstallationDevice: boolean = false;
  isEdittingPendingRequestDevice: boolean = false;
  isAssignedToCustomer: boolean = false;
  mapUrl$: Observable<SafeResourceUrl> | undefined;
  private map: L.Map | null = null;

  constructor(
    private deviceService: DeviceManagementService,
    private fb: FormBuilder,
    private datePipe: DatePipe,
    private sanitizer: DomSanitizer,
    private http: HttpClient,
  ) {
    this.debouncedSearch = _.debounce(() => {
      this.pageIndex = 1;
      this.loadPagedDevices();
    }, 500);

    this.deviceForm = this.fb.group({
      deviceName: ['', Validators.required],
      serialNumber: ['', Validators.required],
      manufacturer: ['', Validators.required],
      model: ['', Validators.required],
      manufactureDate: [null, [Validators.required, this.yearValidator()]],
    });

    this.devicesFormArray = this.fb.array([]);

    this.createDeviceForm = this.fb.group({
      devices: this.devicesFormArray,
    });

    this.initDeviceForm();
  }

  ngOnInit(): void {
    this.loadAllDevices();

    this.activeDetailsTab = 'details';
  }

  initDeviceForm(): void {
    this.devicesFormArray = this.fb.array([this.createDeviceFormGroup()]);

    this.createDeviceForm = this.fb.group({
      devices: this.devicesFormArray,
    });
  }

  createDeviceFormGroup(): FormGroup {
    return this.fb.group({
      deviceName: ['', Validators.required],
      serialNumber: ['', Validators.required],
      manufacturer: ['', Validators.required],
      model: ['', Validators.required],
      manufactureDate: [null, [Validators.required, this.yearValidator()]],
      status: [DeviceStatus.AVAILABLE, Validators.required],
    });
  }

  get deviceControls(): FormArray {
    return this.createDeviceForm.get('devices') as FormArray;
  }

  addDevice(): void {
    this.deviceControls.push(this.createDeviceFormGroup());
  }

  removeDevice(index: number): void {
    if (this.deviceControls.length > 1) {
      this.deviceControls.removeAt(index);
    }
  }

  onTabChange(tab: 'details' | 'location' | 'history' | 'config'): void {
    this.activeDetailsTab = tab;
    if (tab === 'location') {
      this.initMap();
    }
  }

  ngOnDestroy(): void {
    if (this.debouncedSearch) {
      this.debouncedSearch.cancel();
    }
    if (this.map) {
      this.map.remove();
      this.map = null;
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

  getValidStatusTransitions(currentStatus: DeviceStatus): DeviceStatus[] {
    switch (currentStatus) {
      case DeviceStatus.AVAILABLE:
        return [DeviceStatus.AVAILABLE, DeviceStatus.MAINTENANCE, DeviceStatus.INACTIVE];
      case DeviceStatus.PENDING_REQUEST:
        return [DeviceStatus.PENDING_REQUEST];
      case DeviceStatus.PENDING_INSTALLATION:
        return [DeviceStatus.INSTALLED];
      case DeviceStatus.INSTALLED:
        return [DeviceStatus.INSTALLED, DeviceStatus.MAINTENANCE];
      case DeviceStatus.MAINTENANCE:
        return [DeviceStatus.MAINTENANCE, DeviceStatus.AVAILABLE, DeviceStatus.INACTIVE];
      case DeviceStatus.INACTIVE:
        return [DeviceStatus.INACTIVE, DeviceStatus.AVAILABLE];
      default:
        return [];
    }
  }
  loadAllDevices(): void {
    this.loading = true;

    const params: DevicePagedRequest = {
      pageIndex: 1,
      pageSize: 1000,
      searchTerm: '',
    };

    this.deviceService
      .getPagedDevices(params)
      .pipe(
        finalize(() => {
          this.loading = false;
        }),
      )
      .subscribe({
        next: (response) => {
          if (response.success) {
            this.allDevices = response.data.map((device) => ({
              ...device,
              deviceAssignments: device.deviceAssignments || [],
              installationDates: device.installationDates || [],
            }));
            this.totalCount = response.totalCount;
            this.applyClientSideFiltering();
          } else {
            toast.error(response.message || 'Lỗi khi tải danh sách thiết bị');
          }
        },
        error: (error) => {
          console.error('Error loading devices:', error);
          this.handleErrorMessages(error);
        },
      });
  }

  applyClientSideFiltering(): void {
    if (!this.allDevices?.length) return;

    let filtered = [...this.allDevices];

    if (this.searchTerm) {
      const searchLower = this.searchTerm.toLowerCase();
      filtered = filtered.filter(
        (device) =>
          device.deviceName?.toLowerCase().includes(searchLower) ||
          device.serialNumber?.toLowerCase().includes(searchLower) ||
          device.code?.toLowerCase().includes(searchLower) ||
          device.model?.toLowerCase().includes(searchLower) ||
          device.manufacturer?.toLowerCase().includes(searchLower),
      );
    }

    if (this.filterConfig.status) {
      filtered = filtered.filter((device) => device.status === this.filterConfig.status);
    }

    if (this.filterConfig.model) {
      const modelLower = this.filterConfig.model.toLowerCase();
      filtered = filtered.filter((device) => device.model?.toLowerCase().includes(modelLower));
    }

    if (this.filterConfig.code) {
      const codeLower = this.filterConfig.code.toLowerCase();
      filtered = filtered.filter((device) => device.code?.toLowerCase().includes(codeLower));
    }

    if (this.filterConfig.serialNumber) {
      const serialLower = this.filterConfig.serialNumber.toLowerCase();
      filtered = filtered.filter((device) => device.serialNumber?.toLowerCase().includes(serialLower));
    }

    // Location filters
    if (this.filterConfig.city) {
      const cityLower = this.filterConfig.city.toLowerCase();
      filtered = filtered.filter((device) => {
        // Check in installationDates
        if (device.installationDates?.some((install) => install.city?.toLowerCase().includes(cityLower))) {
          return true;
        }

        // Check in deviceAssignments
        return device.deviceAssignments?.some((assign) => assign.city?.toLowerCase().includes(cityLower));
      });
    }

    if (this.filterConfig.district) {
      const districtLower = this.filterConfig.district.toLowerCase();
      filtered = filtered.filter((device) => {
        // Check in installationDates
        if (device.installationDates?.some((install) => install.district?.toLowerCase().includes(districtLower))) {
          return true;
        }

        // Check in deviceAssignments
        return device.deviceAssignments?.some((assign) => assign.district?.toLowerCase().includes(districtLower));
      });
    }

    if (this.filterConfig.address) {
      const addressLower = this.filterConfig.address.toLowerCase();
      filtered = filtered.filter((device) => {
        // Check in installationDates
        if (device.installationDates?.some((install) => install.address?.toLowerCase().includes(addressLower))) {
          return true;
        }

        // Check in deviceAssignments
        return device.deviceAssignments?.some(
          (assign) => 'location' in assign && assign.location?.toLowerCase().includes(addressLower),
        );
      });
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

    this.applyClientSideFiltering();
    this.isRefreshing = false;
    this.loading = false;
  }

  refreshData(): void {
    this.loadAllDevices();
  }

  calculateActualDate(startDate: string | Date | null | undefined): Date {
    if (!startDate) return new Date();

    const date = new Date(startDate);
    if (isNaN(date.getTime())) return new Date();

    const actualDate = new Date(date);
    actualDate.setDate(date.getDate() + 3);
    return actualDate;
  }

  getInstallationStatusText(installation: DeviceAssignment | InstallationInfo | null | undefined): string {
    if (!installation || !installation.startDate) {
      return 'Không xác định';
    }

    try {
      const startDate = new Date(installation.startDate);
      if (isNaN(startDate.getTime())) return 'Không xác định';

      const today = new Date();

      if (today < startDate) {
        return 'Chờ lắp đặt';
      } else {
        const actualDate = this.calculateActualDate(installation.startDate);
        if (today < actualDate) {
          return 'Đang lắp đặt';
        } else {
          return 'Đã lắp đặt';
        }
      }
    } catch (error) {
      console.error('Error calculating installation status:', error);
      return 'Không xác định';
    }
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
    this.pageIndex = 1;
    this.applyClientSideFiltering();
  }

  resetFilters(): void {
    this.filterConfig = {
      status: '',
      model: '',
      code: '',
      serialNumber: '',
      city: '',
      district: '',
      address: '',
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
      case DeviceStatus.PENDING_REQUEST:
        return 'Chờ yêu cầu';
      case DeviceStatus.PENDING_INSTALLATION:
        return 'Chờ lắp đặt';
      case DeviceStatus.INSTALLED:
        return 'Đã lắp đặt';
      case DeviceStatus.MAINTENANCE:
        return 'Đang bảo trì';
      case DeviceStatus.INACTIVE:
        return 'Không hoạt động';
      default:
        return 'Không xác định';
    }
  }

  getStatusClass(status: DeviceStatus): string {
    switch (status) {
      case DeviceStatus.AVAILABLE:
        return 'inline-flex items-center gap-1 px-2 py-1 text-xs font-medium rounded-full bg-emerald-50 text-emerald-600 whitespace-nowrap';
      case DeviceStatus.PENDING_REQUEST:
        return 'inline-flex items-center gap-1 px-2 py-1 text-xs font-medium rounded-full bg-indigo-50 text-indigo-600 whitespace-nowrap';
      case DeviceStatus.PENDING_INSTALLATION:
        return 'inline-flex items-center gap-1 px-2 py-1 text-xs font-medium rounded-full bg-purple-50 text-purple-600 whitespace-nowrap';
      case DeviceStatus.INSTALLED:
        return 'inline-flex items-center gap-1 px-2 py-1 text-xs font-medium rounded-full bg-blue-50 text-blue-600 whitespace-nowrap';
      case DeviceStatus.MAINTENANCE:
        return 'inline-flex items-center gap-1 px-2 py-1 text-xs font-medium rounded-full bg-yellow-50 text-yellow-600 whitespace-nowrap';
      case DeviceStatus.INACTIVE:
        return 'inline-flex items-center gap-1 px-2 py-1 text-xs font-medium rounded-full bg-gray-50 text-gray-600 whitespace-nowrap';
      default:
        return 'inline-flex items-center gap-1 px-2 py-1 text-xs font-medium rounded-full bg-gray-50 text-gray-600 whitespace-nowrap';
    }
  }

  openCreateModal(): void {
    this.initDeviceForm();
    this.showCreateModal = true;
  }

  openEditModal(device: Device): void {
    this.selectedDevice = device;

    const isAssignedToCustomer = device.customerInfo !== undefined && device.customerInfo !== null;

    this.isEdittingInstalledDevice = device.status === DeviceStatus.INSTALLED;
    this.isEdittingPendingInstallationDevice = device.status === DeviceStatus.PENDING_INSTALLATION;
    this.isEdittingPendingRequestDevice = device.status === DeviceStatus.PENDING_REQUEST;
    this.isAssignedToCustomer = isAssignedToCustomer;

    const isStatusReadOnly =
      this.isEdittingPendingInstallationDevice || this.isEdittingPendingRequestDevice || isAssignedToCustomer;

    const statusValidator = (control: AbstractControl): { [key: string]: any } | null => {
      const newStatus = control.value;

      if (newStatus === device.status) return null;

      const validTransitions = this.getValidStatusTransitions(device.status);

      if (validTransitions.includes(newStatus)) {
        return null;
      }

      return { invalidStatusTransition: true };
    };

    this.deviceForm = this.fb.group({
      deviceName: [
        {
          value: device.deviceName,
          disabled: isAssignedToCustomer,
        },
        Validators.required,
      ],
      serialNumber: [
        {
          value: device.serialNumber,
          disabled: isAssignedToCustomer,
        },
        Validators.required,
      ],
      manufacturer: [
        {
          value: device.manufacturer,
          disabled: isAssignedToCustomer,
        },
        Validators.required,
      ],
      model: [
        {
          value: device.model,
          disabled: isAssignedToCustomer,
        },
        Validators.required,
      ],
      status: [
        {
          value: device.status,
          disabled: isStatusReadOnly,
        },
        [Validators.required, statusValidator],
      ],
      manufactureDate: [
        {
          value: this.formatDateForInput(device.manufactureDate),
          disabled: isAssignedToCustomer,
        },
        [Validators.required, this.yearValidator()],
      ],
    });

    if (this.deviceForm.get('status')) {
      this.deviceForm.get('status')?.setErrors(null);
    }

    this.showEditModal = true;
  }

  updateDeviceToInstalled(deviceId: string): void {
    if (!deviceId) return;

    this.loading = true;

    this.deviceService.confirmDeviceInstallation(deviceId).subscribe({
      next: (response) => {
        if (response.success) {
          toast.success('Đã cập nhật thiết bị sang trạng thái Đã lắp đặt');
          this.loadAllDevices();
          this.closeModals();
        } else {
          toast.error(response.message || 'Lỗi khi cập nhật thiết bị');
        }
        this.loading = false;
      },
      error: (error) => {
        console.error('Error confirming device installation:', error);
        this.handleErrorMessages(error);
        this.loading = false;
      },
    });
  }

  moveToMaintenance(deviceId: string): void {
    if (!deviceId) return;

    this.loading = true;

    this.deviceService.moveDeviceToMaintenance(deviceId).subscribe({
      next: (response) => {
        if (response.success) {
          toast.success('Đã chuyển thiết bị sang chế độ bảo trì');
          this.loadAllDevices();
          this.closeModals();
        } else {
          toast.error(response.message || 'Lỗi khi chuyển thiết bị sang chế độ bảo trì');
        }
        this.loading = false;
      },
      error: (error) => {
        console.error('Error moving device to maintenance:', error);
        this.handleErrorMessages(error);
        this.loading = false;
      },
    });
  }

  restoreFromMaintenance(deviceId: string): void {
    if (!deviceId) return;

    this.loading = true;

    this.deviceService.restoreDeviceFromMaintenance(deviceId).subscribe({
      next: (response) => {
        if (response.success) {
          toast.success('Đã khôi phục thiết bị từ chế độ bảo trì');
          this.loadAllDevices();
          this.closeModals();
        } else {
          toast.error(response.message || 'Lỗi khi khôi phục thiết bị từ chế độ bảo trì');
        }
        this.loading = false;
      },
      error: (error) => {
        console.error('Error restoring device from maintenance:', error);
        this.handleErrorMessages(error);
        this.loading = false;
      },
    });
  }

  async viewDetails(deviceId: string): Promise<void> {
    try {
      this.loading = true;
      const response = await this.deviceService.getDeviceById(deviceId).toPromise();

      if (response?.success && response.data) {
        this.selectedDevice = {
          ...response.data,
          deviceAssignments: response.data.deviceAssignments || [],
          installationDates: response.data.installationDates || [],
        };

        this.showDetailsModal = true;
        this.activeDetailsTab = 'details';

        this.mapUrl$ = of(this.sanitizer.bypassSecurityTrustResourceUrl('about:blank'));
      } else {
        toast.error(response?.message || 'Không thể tải thông tin thiết bị');
      }
    } catch (error) {
      console.error('Error loading device details:', error);
      this.handleErrorMessages(error);
    } finally {
      this.loading = false;
    }
  }

  closeModals(): void {
    this.showCreateModal = false;
    this.showEditModal = false;
    this.showDetailsModal = false;
    this.showDeleteModal = false;
    this.selectedDevice = null;
    this.deviceToDelete = null;
    this.isEdittingInstalledDevice = false;
    this.isEdittingPendingInstallationDevice = false;
    this.isEdittingPendingRequestDevice = false;

    if (this.showCreateModal) {
      this.createDeviceForm.reset();
    } else if (this.showEditModal) {
      this.deviceForm.reset();
      this.deviceForm.get('status')?.enable();
    }
  }

  onSearch(event: Event): void {
    const value = (event.target as HTMLInputElement).value;
    this.searchTerm = value;
    this.debouncedSearch();
  }

  onPageChange(page: number): void {
    this.pageIndex = page;
    this.loadPagedDevices();
  }

  onPageSizeChange(size: number): void {
    this.pageSize = size;
    this.pageIndex = 1;
    this.loadPagedDevices();
  }

  // Form Submissions
  onSubmitCreate(): void {
    if (this.createDeviceForm.invalid) return;

    this.loading = true;
    const deviceControls = this.createDeviceForm.get('devices') as FormArray;

    const deviceRequests: CreateOrUpdateDeviceRequest[] = deviceControls.controls.map((control) => {
      const device = control.value;
      return {
        deviceName: device.deviceName,
        serialNumber: device.serialNumber,
        manufacturer: device.manufacturer,
        model: device.model,
        manufactureDate: device.manufactureDate,
        status: device.status,
      };
    });

    this.deviceService.createBatchDevices(deviceRequests).subscribe({
      next: (response) => {
        if (response.success) {
          toast.success(`Đã thêm thành công ${deviceRequests.length} thiết bị`);
          this.closeModals();
          this.loadAllDevices();
        } else {
          toast.error(response.message || 'Lỗi khi thêm thiết bị');
        }
      },
      error: (error) => {
        console.error('Error creating devices:', error);
        this.handleErrorMessages(error);
        this.loading = false;
      },
      complete: () => {
        this.loading = false;
      },
    });
  }

  editFromDetails(): void {
    const deviceToEdit = this.selectedDevice;

    this.showDetailsModal = false;

    setTimeout(() => {
      if (deviceToEdit) {
        this.openEditModal(deviceToEdit);
      }
    }, 100);
  }

  onSubmitEdit(): void {
    if (this.deviceForm.invalid) {
      if (this.deviceForm.get('status')?.hasError('invalidStatusTransition')) {
        toast.error('Không thể chuyển trạng thái thiết bị theo cách này');
      }
      return;
    }

    if (!this.selectedDevice) return;

    if (this.isAssignedToCustomer) {
      toast.error('Không thể cập nhật thiết bị đã được phân công cho khách hàng');
      return;
    }

    const request: CreateOrUpdateDeviceRequest = {
      deviceName: this.deviceForm.value.deviceName,
      serialNumber: this.deviceForm.value.serialNumber,
      manufacturer: this.deviceForm.value.manufacturer,
      model: this.deviceForm.value.model,
      manufactureDate: this.deviceForm.value.manufactureDate,
      status: this.deviceForm.get('status')?.enabled ? this.deviceForm.value.status : this.selectedDevice.status,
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
      },
    });
  }

  getCurrentLocation(): InstallationInfo | DeviceAssignment | null {
    if (!this.selectedDevice) return null;

    const installationDates = this.selectedDevice.installationDates || [];
    if (installationDates.length > 0) {
      const sortedInstalls = [...installationDates].sort((a, b) => {
        const dateA = a.startDate ? new Date(a.startDate).getTime() : 0;
        const dateB = b.startDate ? new Date(b.startDate).getTime() : 0;
        return dateB - dateA;
      });

      return sortedInstalls[0];
    }

    const deviceAssignments = this.selectedDevice.deviceAssignments || [];
    if (deviceAssignments.length > 0) {
      const sortedAssignments = [...deviceAssignments].sort((a, b) => {
        const dateA = a.startDate ? new Date(a.startDate).getTime() : 0;
        const dateB = b.startDate ? new Date(b.startDate).getTime() : 0;
        return dateB - dateA;
      });

      return sortedAssignments[0];
    }

    return null;
  }

  getInstallationDate(): Date | null {
    const location = this.getCurrentLocation();
    if (!location || !location.startDate) return null;

    return new Date(location.startDate);
  }

  formatLocation(location: InstallationInfo | DeviceAssignment | null): string {
    if (!location) return 'N/A';

    let result = '';

    if (location.roomNumber) {
      result += `Phòng ${location.roomNumber}`;
    }

    if (location.floor) {
      result += result ? `, Tầng ${location.floor}` : `Tầng ${location.floor}`;
    }

    if ('address' in location && location.address) {
      result += result ? `, ${location.address}` : location.address;
    } else if ('location' in location && location.location) {
      result += result ? `, ${location.location}` : location.location;
    }

    return result || 'N/A';
  }

  getLocationAddress(location: InstallationInfo | DeviceAssignment | null): string {
    if (!location) return 'N/A';

    if ('address' in location && location.address) {
      return location.address;
    } else if ('location' in location && location.location) {
      return location.location;
    }

    return 'Không có thông tin địa chỉ';
  }

  getLocationDistrict(location: InstallationInfo | DeviceAssignment | null): string {
    if (!location) return '';

    if ('district' in location && location.district) {
      return location.district;
    }

    return '';
  }

  getLocationCity(location: InstallationInfo | DeviceAssignment | null): string {
    if (!location) return '';

    if ('city' in location && location.city) {
      return location.city;
    }

    return '';
  }

  getLocationRoomName(location: InstallationInfo | DeviceAssignment | null): string {
    if (!location) return '';

    if ('roomName' in location && location.roomName) {
      return location.roomName;
    }

    return '';
  }

  getDeviceLocation(device: Device): InstallationInfo | DeviceAssignment | null {
    if (!device) return null;

    const installationDates = device.installationDates || [];
    if (installationDates.length > 0) {
      const sortedInstalls = [...installationDates].sort((a, b) => {
        const dateA = a.startDate ? new Date(a.startDate).getTime() : 0;
        const dateB = b.startDate ? new Date(b.startDate).getTime() : 0;
        return dateB - dateA;
      });
      return sortedInstalls[0];
    }

    const deviceAssignments = device.deviceAssignments || [];
    if (deviceAssignments.length > 0) {
      const sortedAssignments = [...deviceAssignments].sort((a, b) => {
        const dateA = a.startDate ? new Date(a.startDate).getTime() : 0;
        const dateB = b.startDate ? new Date(b.startDate).getTime() : 0;
        return dateB - dateA;
      });
      return sortedAssignments[0];
    }

    return null;
  }

  formatDeviceLocation(device: Device): string {
    const location = this.getDeviceLocation(device);
    if (!location) return '—';

    let result = '';

    // Room information
    if (location.roomNumber) {
      result += `Phòng ${location.roomNumber}`;
    }

    if (location.floor) {
      result += result ? `, Tầng ${location.floor}` : `Tầng ${location.floor}`;
    }

    // Location information
    let addressInfo = '';

    if ('address' in location && location.address) {
      addressInfo = location.address;

      if (location.district) {
        addressInfo += `, ${location.district}`;
      }

      if (location.city) {
        addressInfo += `, ${location.city}`;
      }
    } else if ('location' in location && location.location) {
      addressInfo = location.location;
    }

    if (addressInfo) {
      result += result ? ` - ${addressInfo}` : addressInfo;
    }

    return result || '—';
  }

  getLastInstallationDate(device: Device): string {
    const location = this.getDeviceLocation(device);
    if (!location || !location.startDate) return '—';

    return this.datePipe.transform(location.startDate, 'dd/MM/yyyy') || '—';
  }

  getInstalledGateName(device: Device): string {
    const location = this.getDeviceLocation(device);
    if (!location) return '—';

    return location.gateName || '—';
  }

  getInstallationAgeClass(device: Device): string {
    const location = this.getDeviceLocation(device);
    if (!location || !location.startDate) return '';

    const installDate = new Date(location.startDate);
    const now = new Date();

    if (installDate > now) return 'text-indigo-600';

    const diffDays = Math.floor((now.getTime() - installDate.getTime()) / (1000 * 60 * 60 * 24));

    if (diffDays < 7) {
      return 'text-green-600';
    } else if (diffDays < 30) {
      return 'text-blue-600';
    } else if (diffDays < 90) {
      return '';
    } else {
      return 'text-amber-600';
    }
  }

  calculateDaysInstalled(startDate: string | Date | null | undefined): number {
    if (!startDate) return 0;

    try {
      const installDate = new Date(startDate);
      const now = new Date();

      if (installDate > now) return 0;

      return Math.floor((now.getTime() - installDate.getTime()) / (1000 * 60 * 60 * 24));
    } catch (error) {
      console.error('Error calculating days installed:', error);
      return 0;
    }
  }

  getInstallationHistory(): (InstallationInfo | DeviceAssignment)[] {
    if (!this.selectedDevice) return [];

    const history: (InstallationInfo | DeviceAssignment)[] = [];

    if (this.selectedDevice.installationDates?.length) {
      history.push(...this.selectedDevice.installationDates);
    }

    if (this.selectedDevice.deviceAssignments?.length) {
      const installGateIds = new Set(this.selectedDevice.installationDates?.map((install) => install.gateId) || []);

      const uniqueAssignments = this.selectedDevice.deviceAssignments.filter(
        (assign) => !installGateIds.has(assign.gateId),
      );

      history.push(...uniqueAssignments);
    }

    return history.sort((a, b) => {
      const dateA = a.startDate ? new Date(a.startDate).getTime() : 0;
      const dateB = b.startDate ? new Date(b.startDate).getTime() : 0;
      return dateB - dateA;
    });
  }

  copyToClipboard(text: string): void {
    navigator.clipboard.writeText(text).then(
      () => {
        toast.success('Đã sao chép vào clipboard');
      },
      (err) => {
        console.error('Không thể sao chép: ', err);
        toast.error('Không thể sao chép vào clipboard');
      },
    );
  }

  formatInstallationLocation(installation: InstallationInfo | DeviceAssignment | null): string {
    if (!installation) return 'Không có thông tin';

    const addressParts = [];

    if (installation.address) {
      addressParts.push(installation.address);
    }

    if (installation.district) {
      addressParts.push(installation.district);
    }

    if (installation.city) {
      addressParts.push(installation.city);
    }

    return addressParts.length > 0 ? addressParts.join(', ') : 'Không có thông tin địa chỉ';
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
          messages.forEach((message) => {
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

  private getSortValue(device: Device, column: string): any {
    if (!device) return '';

    switch (column.toLowerCase()) {
      case 'devicename':
        return (device.deviceName || '').toLowerCase();
      case 'serialnumber':
        return (device.serialNumber || '').toLowerCase();
      case 'code':
        return (device.code || '').toLowerCase();
      case 'model':
        return (device.model || '').toLowerCase();
      case 'createddate':
        return device.createdDate ? new Date(device.createdDate).getTime() : 0;
      case 'status':
        return device.status || '';
      default:
        return '';
    }
  }

  initMap(): void {
    setTimeout(() => {
      if (this.map) {
        this.map.remove();
      }

      const mapElement = document.getElementById('map');
      if (!mapElement) {
        console.error('Không tìm thấy phần tử map');
        return;
      }

      const defaultIcon = L.icon({
        iconUrl: 'assets/images/marker-icon.png',
        iconRetinaUrl: 'assets/images/marker-icon-2x.png',
        shadowUrl: 'assets/images/marker-shadow.png',
        iconSize: [25, 41],
        iconAnchor: [12, 41],
        popupAnchor: [1, -34],
        shadowSize: [41, 41],
      });
      L.Marker.prototype.options.icon = defaultIcon;

      this.map = L.map('map').setView([16.0544, 108.2022], 5);

      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
        maxZoom: 19,
      }).addTo(this.map);

      const location = this.getCurrentLocation();
      if (location) {
        this.showLocationOnMap(location);
      }
    }, 100);
  }

  showLocationOnMap(location: InstallationInfo | DeviceAssignment): void {
    if (!this.map) return;

    const cityCoords: { [key: string]: { lat: number; lng: number } } = {
      'hà nội': { lat: 21.0278, lng: 105.8342 },
      'hồ chí minh': { lat: 10.7758, lng: 106.7021 },
      'tp.hcm': { lat: 10.7758, lng: 106.7021 },
      'tp hcm': { lat: 10.7758, lng: 106.7021 },
      tphcm: { lat: 10.7758, lng: 106.7021 },
      'đà nẵng': { lat: 16.0544, lng: 108.2022 },
      'cần thơ': { lat: 10.0452, lng: 105.7469 },
      'hải phòng': { lat: 20.8449, lng: 106.6881 },
      huế: { lat: 16.4637, lng: 107.5909 },
      'nha trang': { lat: 12.2388, lng: 109.1969 },
      'quy nhơn': { lat: 13.7695, lng: 109.2235 },
      'an giang': { lat: 10.3736, lng: 105.4385 },
      'bà rịa - vũng tàu': { lat: 10.4111, lng: 107.1367 },
      'bà rịa vũng tàu': { lat: 10.4111, lng: 107.1367 },
      'vũng tàu': { lat: 10.4111, lng: 107.1367 },
      'bắc giang': { lat: 21.2751, lng: 106.1957 },
      'bắc kạn': { lat: 22.1472, lng: 105.8348 },
      'bạc liêu': { lat: 9.294, lng: 105.7278 },
      'bắc ninh': { lat: 21.1861, lng: 106.0763 },
      'bến tre': { lat: 10.2415, lng: 106.3756 },
      'bình định': { lat: 14.1667, lng: 109.0 },
      'bình dương': { lat: 11.3254, lng: 106.477 },
      'bình phước': { lat: 11.75, lng: 106.7235 },
      'bình thuận': { lat: 10.9333, lng: 108.1021 },
      'cà mau': { lat: 9.1797, lng: 105.1517 },
      'cao bằng': { lat: 22.666, lng: 106.2587 },
      'đắk lắk': { lat: 12.6667, lng: 108.038 },
      'đăk lăk': { lat: 12.6667, lng: 108.038 },
      'đắk nông': { lat: 12.0, lng: 107.695 },
      'đăk nông': { lat: 12.0, lng: 107.695 },
      'điện biên': { lat: 21.3833, lng: 103.0167 },
      'đồng nai': { lat: 10.957, lng: 106.842 },
      'đồng tháp': { lat: 10.4938, lng: 105.6882 },
      'gia lai': { lat: 13.9833, lng: 108.0 },
      'hà giang': { lat: 22.8333, lng: 104.9833 },
      'hà nam': { lat: 20.5453, lng: 105.9122 },
      'hà tĩnh': { lat: 18.3428, lng: 105.9057 },
      'hải dương': { lat: 20.9373, lng: 106.3146 },
      'hậu giang': { lat: 9.7846, lng: 105.4701 },
      'hòa bình': { lat: 20.8171, lng: 105.3376 },
      'hưng yên': { lat: 20.8526, lng: 106.0169 },
      'khánh hòa': { lat: 12.2581, lng: 109.1079 },
      'khánh hoà': { lat: 12.2581, lng: 109.1079 },
      'kiên giang': { lat: 10.0167, lng: 105.0833 },
      'kon tum': { lat: 14.35, lng: 108.0 },
      'lai châu': { lat: 22.4, lng: 103.45 },
      'lâm đồng': { lat: 11.9404, lng: 108.4583 },
      'lạng sơn': { lat: 21.8527, lng: 106.761 },
      'lào cai': { lat: 22.4856, lng: 103.9758 },
      'long an': { lat: 10.5333, lng: 106.4167 },
      'nam định': { lat: 20.4339, lng: 106.1773 },
      'nghệ an': { lat: 19.2342, lng: 104.9204 },
      'ninh bình': { lat: 20.2514, lng: 105.9748 },
      'ninh thuận': { lat: 11.5667, lng: 108.9833 },
      'phú thọ': { lat: 21.3992, lng: 105.2218 },
      'phú yên': { lat: 13.0882, lng: 109.0929 },
      'quảng bình': { lat: 17.4833, lng: 106.6 },
      'quảng nam': { lat: 15.55, lng: 108.4833 },
      'quảng ngãi': { lat: 15.1205, lng: 108.7923 },
      'quảng ninh': { lat: 20.9517, lng: 107.0789 },
      'quảng trị': { lat: 16.75, lng: 107.2 },
      'sóc trăng': { lat: 9.6025, lng: 105.975 },
      'sơn la': { lat: 21.3256, lng: 103.9141 },
      'tây ninh': { lat: 11.3135, lng: 106.0943 },
      'thái bình': { lat: 20.4461, lng: 106.34 },
      'thái nguyên': { lat: 21.5928, lng: 105.8442 },
      'thanh hóa': { lat: 19.8075, lng: 105.7764 },
      'tiền giang': { lat: 10.3609, lng: 106.3602 },
      'trà vinh': { lat: 9.9472, lng: 106.342 },
      'tuyên quang': { lat: 21.8233, lng: 105.2142 },
      'vĩnh long': { lat: 10.2537, lng: 105.9722 },
      'vĩnh phúc': { lat: 21.3089, lng: 105.5967 },
      'yên bái': { lat: 21.7229, lng: 104.9113 },
    };

    let lat = 16.0544;
    let lng = 108.2022;
    let zoom = 5;

    if (location.city) {
      const cityLower = location.city.toLowerCase().trim();

      if (cityCoords[cityLower]) {
        lat = cityCoords[cityLower].lat;
        lng = cityCoords[cityLower].lng;
        zoom = 12;
      } else {
        for (const [key, coords] of Object.entries(cityCoords)) {
          if (cityLower.includes(key) || key.includes(cityLower)) {
            lat = coords.lat;
            lng = coords.lng;
            zoom = 12;
            break;
          }
        }
      }
    }

    if (location.district && location.district.trim()) {
      zoom = 14;
    }

    this.map.setView([lat, lng], zoom);

    const marker = L.marker([lat, lng]).addTo(this.map);

    let popupContent = '<div style="max-width: 250px;">';

    if (location.roomNumber) {
      popupContent += `<strong>Phòng ${location.roomNumber}</strong>`;
      if (location.floor) {
        popupContent += `, Tầng ${location.floor}`;
      }
      popupContent += '<br>';
    } else if (location.floor) {
      popupContent += `<strong>Tầng ${location.floor}</strong><br>`;
    }

    if ('address' in location && location.address) {
      popupContent += `${location.address}<br>`;
    } else if ('location' in location && location.location) {
      popupContent += `${location.location}<br>`;
    }

    let locationDetails = '';

    if (location.district) {
      locationDetails += location.district.trim();
    }

    if (location.city) {
      locationDetails += locationDetails ? `, ${location.city.trim()}` : location.city.trim();
    }

    if (locationDetails) {
      popupContent += locationDetails;
    }

    popupContent += '</div>';

    marker.bindPopup(popupContent).openPopup();
  }

  getOrganizationId(): string {
    if (this.selectedDevice?.customerInfo?.organizationId) {
      return this.selectedDevice.customerInfo.organizationId;
    }
    return 'N/A';
  }

  getCompanyId(): string {
    if (this.selectedDevice?.customerInfo?.companyId) {
      return this.selectedDevice.customerInfo.companyId;
    }
    return 'N/A';
  }

  formatFullAddress(): string {
    const location = this.getCurrentLocation();
    if (!location) return 'Không có thông tin địa chỉ';

    const parts = [];

    if (location.roomNumber) {
      parts.push(`Phòng ${location.roomNumber}`);
    }

    if (location.floor) {
      parts.push(`Tầng ${location.floor}`);
    }

    if ('address' in location && location.address) {
      parts.push(location.address.trim());
    } else if ('location' in location && location.location) {
      parts.push(location.location.trim());
    }

    if ('district' in location && location.district) {
      parts.push(location.district.trim());
    }

    if ('city' in location && location.city) {
      parts.push(location.city.trim());
    }

    return parts.join(', ') || 'Không có thông tin địa chỉ';
  }
}
