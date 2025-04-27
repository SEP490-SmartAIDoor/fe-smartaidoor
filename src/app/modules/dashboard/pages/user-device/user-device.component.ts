import { Component, ElementRef, OnInit, ViewChild, ViewEncapsulation } from '@angular/core';
import { DeviceManagementService } from 'src/app/core/services/device-management.service';
import { CustomerSubscriptionInfo } from 'src/app/core/models/subscription-response';
import { DeviceAssignedByAdminResponse } from 'src/app/core/models/userdevice-response';
import {
  AssignDeviceToCustomerRequest,
  UnassignDeviceFromCustomerRequest,
} from 'src/app/core/models/userdevice-request';
import { Device, DeviceStatus } from 'src/app/core/models/device.model';
import { finalize } from 'rxjs/operators';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { FormsModule, ReactiveFormsModule } from '@angular/forms';
import { AngularSvgIconModule } from 'angular-svg-icon';
import { toast } from 'ngx-sonner';
import { CdkDragDrop, DragDropModule, moveItemInArray, transferArrayItem } from '@angular/cdk/drag-drop';
import { animate, style, transition, trigger } from '@angular/animations';
import { DevicePagedRequest } from '../../models/requests/device-paged-requests.model';

@Component({
  selector: 'app-user-device',
  standalone: true,
  imports: [CommonModule, RouterModule, ReactiveFormsModule, FormsModule, AngularSvgIconModule, DragDropModule],
  templateUrl: './user-device.component.html',
  styleUrls: ['./user-device.component.scss'],
  encapsulation: ViewEncapsulation.None,
  animations: [
    trigger('fadeAnimation', [
      transition(':enter', [style({ opacity: 0 }), animate('300ms', style({ opacity: 1 }))]),
      transition(':leave', [animate('300ms', style({ opacity: 0 }))]),
    ]),
    trigger('slideAnimation', [
      transition(':enter', [
        style({ transform: 'translateY(-20px)', opacity: 0 }),
        animate('300ms ease-out', style({ transform: 'translateY(0)', opacity: 1 })),
      ]),
      transition(':leave', [animate('300ms ease-in', style({ transform: 'translateY(-20px)', opacity: 0 }))]),
    ]),
  ],
})
export class UserDeviceComponent implements OnInit {
  @ViewChild('assignedDevicesSection') assignedDevicesSection!: ElementRef;
  customers: CustomerSubscriptionInfo[] = [];
  selectedCustomer: CustomerSubscriptionInfo | null = null;
  assignedDevices: DeviceAssignedByAdminResponse[] = [];
  availableDevices: Device[] = [];
  filteredAssignedDevices: DeviceAssignedByAdminResponse[] = [];
  filteredAvailableDevices: Device[] = [];
  loading: boolean = false;
  isRefreshing: boolean = false;
  searchTerm: string = '';
  pageIndex: number = 1;
  pageSize: number = 10;
  totalCount: number = 0;
  totalPages: number = 0;
  showAvailableDevices: boolean = false;
  deviceToAssign: Device | null = null;
  showFilters: boolean = false;
  showConfirmDialog: boolean = false;
  deviceToUnassign: DeviceAssignedByAdminResponse | null = null;
  filterConfig = {
    personName: '',
    email: '',
    companyName: '',
  };
  sortConfig = { column: 'personName', direction: 'asc' };
  confirmDialogZIndex: number = 60;
  selectedDevices: Device[] = [];
  globalSearchTerm: string = '';
  deviceSearchTerm: string = '';
  serialNumberSearchTerm: string = '';
  assignedDevicesPageIndex: number = 1;
  assignedDevicesPageSize: number = 10;
  assignedDevicesTotalPages: number = 0;
  paginatedAssignedDevices: DeviceAssignedByAdminResponse[] = [];
  paginatedCustomers: CustomerSubscriptionInfo[] = [];

  constructor(private deviceService: DeviceManagementService) {}

  ngOnInit(): void {
    this.loadCustomersWithActiveSubscription();
    this.loadAvailableDevices();
  }

  toggleFilters(): void {
    this.showFilters = !this.showFilters;
  }

  applyFilters(): void {
    this.applyClientSideFiltering();
  }

  resetFilters(): void {
    this.filterConfig = { personName: '', email: '', companyName: '' };
    this.globalSearchTerm = '';
    this.deviceSearchTerm = '';
    this.applyClientSideFiltering();
    this.loadCustomersWithActiveSubscription();
  }

  loadCustomersWithActiveSubscription(): void {
    this.loading = this.customers.length === 0;
    this.isRefreshing = this.customers.length > 0;

    this.deviceService
      .getCustomersWithActiveSubscription()
      .pipe(
        finalize(() => {
          this.loading = false;
          this.isRefreshing = false;
        }),
      )
      .subscribe({
        next: (response) => {
          if (response.success) {
            this.customers = response.data;

            this.globalSearchTerm = '';
            this.filterConfig = { personName: '', email: '', companyName: '' };

            this.applyClientSideFiltering();
            this.updateCustomerPagination();
          } else {
            toast.error(response.message || 'Lỗi khi tải danh sách khách hàng');
          }
        },
        error: (error) => {
          console.error('Error loading customers:', error);
          toast.error('Lỗi khi tải danh sách khách hàng');
        },
      });
  }

  loadAvailableDevices(): void {
    this.loading = this.availableDevices.length === 0;
    this.isRefreshing = this.availableDevices.length > 0;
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
          this.isRefreshing = false;
        }),
      )
      .subscribe({
        next: (response) => {
          if (response.success) {
            this.availableDevices = response.data.filter((device) => device.status === DeviceStatus.AVAILABLE);
            this.applyClientSideFiltering();
          } else {
            toast.error(response.message || 'Lỗi khi tải danh sách thiết bị có sẵn');
          }
        },
        error: (error) => {
          console.error('Error loading available devices:', error);
          toast.error('Lỗi khi tải danh sách thiết bị có sẵn');
        },
      });
  }

  onSelectCustomer(customer: CustomerSubscriptionInfo): void {
    this.selectedCustomer = customer;
    this.pageIndex = 1;
    this.searchTerm = '';
    this.selectedDevices = [];

    this.serialNumberSearchTerm = '';
    this.assignedDevicesPageIndex = 1;
    this.assignedDevicesPageSize = 10;

    this.loadAssignedDevices();

    setTimeout(() => {
      if (this.assignedDevicesSection) {
        this.assignedDevicesSection.nativeElement.scrollIntoView({
          behavior: 'smooth',
          block: 'start',
        });
      }
    }, 300);
  }

  loadAssignedDevices(): void {
    if (!this.selectedCustomer) return;

    this.loading = this.assignedDevices.length === 0;
    this.isRefreshing = this.assignedDevices.length > 0;

    this.deviceService
      .getDevicesAssignedToCustomer()
      .pipe(
        finalize(() => {
          this.loading = false;
          this.isRefreshing = false;
        }),
      )
      .subscribe({
        next: (response) => {
          if (response.success) {
            this.assignedDevices = response.data.filter(
              (device) =>
                device.customerInfo.userId === this.selectedCustomer!.userID &&
                device.companyId === this.selectedCustomer!.companyID,
            );
            this.applyClientSideFiltering();
            this.serialNumberSearchTerm = '';
            this.assignedDevicesPageIndex = 1;
            this.applySerialNumberFilter();
            this.updateAssignedDevicesPagination();
          } else {
            toast.error(response.message || 'Lỗi khi tải danh sách thiết bị');
          }
        },
        error: (error) => {
          console.error('Error loading assigned devices:', error);
          toast.error('Lỗi khi tải danh sách thiết bị');
        },
      });
  }

  applyClientSideFiltering(): void {
    let filteredCustomers = [...this.customers];

    if (this.globalSearchTerm) {
      const searchLower = this.globalSearchTerm.toLowerCase().trim();
      filteredCustomers = filteredCustomers.filter(
        (customer) =>
          customer.personName?.toLowerCase().includes(searchLower) ||
          customer.email?.toLowerCase().includes(searchLower) ||
          customer.organizationName?.toLowerCase().includes(searchLower) ||
          customer.companyName?.toLowerCase().includes(searchLower) ||
          customer.phoneNumber?.toLowerCase().includes(searchLower) ||
          customer.orderCode?.toLowerCase().includes(searchLower),
      );
    }

    if (this.filterConfig.personName) {
      const nameLower = this.filterConfig.personName.toLowerCase().trim();
      filteredCustomers = filteredCustomers.filter((customer) => customer.personName.toLowerCase().includes(nameLower));
    }
    if (this.filterConfig.email) {
      const emailLower = this.filterConfig.email.toLowerCase().trim();
      filteredCustomers = filteredCustomers.filter((customer) => customer.email.toLowerCase().includes(emailLower));
    }
    if (this.filterConfig.companyName) {
      const companyLower = this.filterConfig.companyName.toLowerCase().trim();
      filteredCustomers = filteredCustomers.filter((customer) =>
        customer.companyName.toLowerCase().includes(companyLower),
      );
    }

    this.customers = filteredCustomers;
    this.totalCount = this.customers.length;

    let filteredAssigned = [...this.assignedDevices];

    if (this.deviceSearchTerm) {
      const searchLower = this.deviceSearchTerm.toLowerCase();
      filteredAssigned = filteredAssigned.filter(
        (device) =>
          device.deviceName?.toLowerCase().includes(searchLower) ||
          device.serialNumber?.toLowerCase().includes(searchLower) ||
          device.model?.toLowerCase().includes(searchLower) ||
          device.code?.toLowerCase().includes(searchLower),
      );
    }

    const totalAssignedCount = filteredAssigned.length;
    this.totalPages = Math.ceil(totalAssignedCount / this.pageSize);
    const startIndex = (this.pageIndex - 1) * this.pageSize;
    this.filteredAssignedDevices = filteredAssigned.slice(startIndex, startIndex + this.pageSize);

    let filteredAvailable = [...this.availableDevices];
    if (this.deviceSearchTerm) {
      const searchLower = this.deviceSearchTerm.toLowerCase();
      filteredAvailable = filteredAvailable.filter(
        (device) =>
          device.deviceName?.toLowerCase().includes(searchLower) ||
          device.serialNumber?.toLowerCase().includes(searchLower) ||
          device.model?.toLowerCase().includes(searchLower) ||
          device.code?.toLowerCase().includes(searchLower),
      );
    }

    filteredAvailable = filteredAvailable.filter(
      (device) => !this.selectedDevices.some((d) => d.deviceID === device.deviceID),
    );

    this.filteredAvailableDevices = filteredAvailable;
    this.updateCustomerPagination();
  }

  onGlobalSearch(): void {
    if (!this.globalSearchTerm) {
      this.loadCustomersWithActiveSubscription();
      return;
    }

    this.pageIndex = 1;
    this.applyClientSideFiltering();
  }

  onDeviceSearch(): void {
    this.pageIndex = 1;
    this.applyClientSideFiltering();
  }

  onPageSizeChange(newSize: number): void {
    this.pageSize = Number(newSize);
    this.pageIndex = 1;
    this.updateCustomerPagination();
  }

  onSort(column: string): void {
    if (this.sortConfig.column === column) {
      this.sortConfig.direction = this.sortConfig.direction === 'asc' ? 'desc' : 'asc';
    } else {
      this.sortConfig.column = column;
      this.sortConfig.direction = 'asc';
    }

    if (['deviceName', 'serialNumber', 'model', 'code'].includes(column)) {
      this.sortAssignedDevices(column, this.sortConfig.direction);
      this.updateAssignedDevicesPagination();
    } else {
      this.sortData(this.sortConfig.column, this.sortConfig.direction);
      this.applyClientSideFiltering();
    }
  }

  updateCustomerPagination(): void {
    const startIndex = (this.pageIndex - 1) * this.pageSize;
    const endIndex = Math.min(startIndex + this.pageSize, this.customers.length);

    this.paginatedCustomers = this.customers.slice(startIndex, endIndex);
    this.totalPages = Math.ceil(this.customers.length / this.pageSize);
  }

  sortData(column: string, direction: string): void {
    const multiplier = direction === 'asc' ? 1 : -1;

    this.customers.sort((a, b) => {
      let valueA, valueB;

      switch (column) {
        case 'personName':
          valueA = a.personName?.toLowerCase() || '';
          valueB = b.personName?.toLowerCase() || '';
          break;
        case 'email':
          valueA = a.email?.toLowerCase() || '';
          valueB = b.email?.toLowerCase() || '';
          break;
        case 'companyName':
          valueA = a.companyName?.toLowerCase() || '';
          valueB = b.companyName?.toLowerCase() || '';
          break;
        case 'organizationName':
          valueA = a.organizationName?.toLowerCase() || '';
          valueB = b.organizationName?.toLowerCase() || '';
          break;
        case 'orderCode':
          valueA = a.orderCode?.toLowerCase() || '';
          valueB = b.orderCode?.toLowerCase() || '';
          break;
        case 'totalPrice':
          valueA = a.totalPrice || 0;
          valueB = b.totalPrice || 0;
          break;
        case 'startDate':
          valueA = a.startDate ? new Date(a.startDate).getTime() : 0;
          valueB = b.startDate ? new Date(b.startDate).getTime() : 0;
          break;
        case 'endDate':
          valueA = a.endDate ? new Date(a.endDate).getTime() : 0;
          valueB = b.endDate ? new Date(b.endDate).getTime() : 0;
          break;
        case 'orderStatus':
          valueA = a.orderStatus?.toLowerCase() || '';
          valueB = b.orderStatus?.toLowerCase() || '';
          break;
        default:
          valueA = a[column as keyof CustomerSubscriptionInfo] || '';
          valueB = b[column as keyof CustomerSubscriptionInfo] || '';
      }

      if (typeof valueA === 'string' && typeof valueB === 'string') {
        return valueA.localeCompare(valueB) * multiplier;
      }

      return (valueA < valueB ? -1 : valueA > valueB ? 1 : 0) * multiplier;
    });

    if (this.selectedCustomer) {
      this.sortAssignedDevices(column, direction);
    }
  }

  sortAssignedDevices(column: string, direction: string): void {
    const multiplier = direction === 'asc' ? 1 : -1;

    // Sort the original array
    this.assignedDevices.sort((a, b) => {
      let valueA, valueB;

      switch (column) {
        case 'deviceName':
          valueA = a.deviceName?.toLowerCase() || '';
          valueB = b.deviceName?.toLowerCase() || '';
          break;
        case 'serialNumber':
          valueA = a.serialNumber?.toLowerCase() || '';
          valueB = b.serialNumber?.toLowerCase() || '';
          break;
        case 'model':
          valueA = a.model?.toLowerCase() || '';
          valueB = b.model?.toLowerCase() || '';
          break;
        case 'code':
          valueA = a.code?.toLowerCase() || '';
          valueB = b.code?.toLowerCase() || '';
          break;
        default:
          valueA = a[column as keyof DeviceAssignedByAdminResponse] || '';
          valueB = b[column as keyof DeviceAssignedByAdminResponse] || '';
      }

      if (typeof valueA === 'string' && typeof valueB === 'string') {
        return valueA.localeCompare(valueB) * multiplier;
      }

      return (valueA < valueB ? -1 : valueA > valueB ? 1 : 0) * multiplier;
    });

    if (this.serialNumberSearchTerm) {
      this.applySerialNumberFilter();
    } else {
      this.filteredAssignedDevices = [...this.assignedDevices];
    }
  }

  onPageChange(newPage: number): void {
    if (newPage < 1 || newPage > this.totalPages) return;
    this.pageIndex = newPage;
    this.updateCustomerPagination();
  }

  toggleAvailableDevices(): void {
    this.showAvailableDevices = !this.showAvailableDevices;
    if (!this.showAvailableDevices) {
      this.selectedDevices = [];
      this.filteredAvailableDevices = [...this.availableDevices];
    } else {
      this.applyClientSideFiltering();
    }
  }

  selectDeviceToAssign(device: Device): void {
    if (this.selectedDevices.some((d) => d.deviceID === device.deviceID)) {
      this.selectedDevices = this.selectedDevices.filter((d) => d.deviceID !== device.deviceID);
      this.filteredAvailableDevices.push(device);
      toast.info(`Đã xóa thiết bị ${device.deviceName} khỏi danh sách chọn`);
    } else {
      this.selectedDevices.push(device);
      this.filteredAvailableDevices = this.filteredAvailableDevices.filter((d) => d.deviceID !== device.deviceID);
      toast.info(`Đã thêm thiết bị ${device.deviceName} vào danh sách chọn`);
    }
  }

  confirmUnassignDevice(device: DeviceAssignedByAdminResponse): void {
    this.deviceToUnassign = device;
    this.showConfirmDialog = true;
    this.confirmDialogZIndex = 60;
  }

  cancelUnassign(): void {
    this.deviceToUnassign = null;
    this.showConfirmDialog = false;
  }

  onSerialNumberSearch(): void {
    this.assignedDevicesPageIndex = 1;
    this.applySerialNumberFilter();
    this.updateAssignedDevicesPagination();
  }

  applySerialNumberFilter(): void {
    if (this.serialNumberSearchTerm) {
      const searchLower = this.serialNumberSearchTerm.toLowerCase().trim();
      this.filteredAssignedDevices = this.assignedDevices.filter((device) =>
        device.serialNumber?.toLowerCase().includes(searchLower),
      );
    } else {
      this.filteredAssignedDevices = [...this.assignedDevices];
    }

    this.updateAssignedDevicesPagination();
  }

  updateAssignedDevicesPagination(): void {
    const totalAssignedCount = this.filteredAssignedDevices.length;
    this.assignedDevicesTotalPages = Math.ceil(totalAssignedCount / this.assignedDevicesPageSize);

    if (this.assignedDevicesPageIndex > this.assignedDevicesTotalPages && this.assignedDevicesTotalPages > 0) {
      this.assignedDevicesPageIndex = 1;
    }

    const startIndex = (this.assignedDevicesPageIndex - 1) * this.assignedDevicesPageSize;
    this.paginatedAssignedDevices = this.filteredAssignedDevices.slice(
      startIndex,
      startIndex + this.assignedDevicesPageSize,
    );
  }

  onAssignedDevicesPageSizeChange(newSize: number): void {
    this.assignedDevicesPageSize = Number(newSize);
    this.assignedDevicesPageIndex = 1;
    this.updateAssignedDevicesPagination();
  }

  onAssignedDevicesPageChange(newPage: number): void {
    if (newPage < 1 || newPage > this.assignedDevicesTotalPages) return;
    this.assignedDevicesPageIndex = newPage;
    this.updateAssignedDevicesPagination();
  }

  proceedWithUnassign(): void {
    if (!this.deviceToUnassign || !this.selectedCustomer) return;

    const request: UnassignDeviceFromCustomerRequest = {
      userID: this.selectedCustomer.userID,
      deviceId: this.deviceToUnassign.deviceId,
    };

    const deviceBackup = { ...this.deviceToUnassign };
    const prevAssignedDevices = [...this.assignedDevices];
    const prevFilteredAssignedDevices = [...this.filteredAssignedDevices];
    const prevCurrentAssignedDevices = this.selectedCustomer.currentAssignedDevices;

    this.assignedDevices = this.assignedDevices.filter((d) => d.deviceId !== this.deviceToUnassign!.deviceId);
    this.filteredAssignedDevices = this.filteredAssignedDevices.filter(
      (d) => d.deviceId !== this.deviceToUnassign!.deviceId,
    );
    this.selectedCustomer.currentAssignedDevices = Math.max(0, this.selectedCustomer.currentAssignedDevices - 1);

    const totalAssignedCount = this.assignedDevices.length;
    this.totalPages = Math.ceil(totalAssignedCount / this.pageSize);

    this.loading = true;
    this.deviceService
      .unassignDeviceFromCustomer(request)
      .pipe(
        finalize(() => {
          this.loading = false;
        }),
      )
      .subscribe({
        next: (response) => {
          if (response.success) {
            toast.success(`Đã hủy phân công thiết bị ${deviceBackup.deviceName}`);
            this.loadAssignedDevices();
            this.loadAvailableDevices();
          } else {
            this.assignedDevices = prevAssignedDevices;
            this.filteredAssignedDevices = prevFilteredAssignedDevices;
            this.selectedCustomer!.currentAssignedDevices = prevCurrentAssignedDevices;
            this.totalPages = Math.ceil(totalAssignedCount / this.pageSize);
            toast.error(response.message || 'Lỗi khi hủy phân công thiết bị');
          }
        },
        error: (error) => {
          console.error('Error unassigning device:', error);
          this.assignedDevices = prevAssignedDevices;
          this.filteredAssignedDevices = prevFilteredAssignedDevices;
          this.selectedCustomer!.currentAssignedDevices = prevCurrentAssignedDevices;
          this.totalPages = Math.ceil(totalAssignedCount / this.pageSize);
          this.handleErrorMessages(error);
        },
      });

    this.showConfirmDialog = false;
    this.deviceToUnassign = null;
  }

  getCustomerStatusClass(customer: CustomerSubscriptionInfo): string {
    if (!customer.orderStatus) return 'status-indicator-muted';

    switch (customer.orderStatus.toLowerCase()) {
      case 'pending':
        return 'status-indicator-warning';
      case 'completed':
        return 'status-indicator-success';
      case 'cancelled':
        return 'status-indicator-danger';
      default:
        return 'status-indicator-muted';
    }
  }

  getCustomerStatusText(customer: CustomerSubscriptionInfo): string {
    if (!customer.orderStatus) return 'Không xác định';

    switch (customer.orderStatus.toLowerCase()) {
      case 'pending':
        return 'Chờ xử lý';
      case 'completed':
        return 'Hoàn thành';
      case 'cancelled':
        return 'Đã hủy';
      default:
        return customer.orderStatus;
    }
  }

  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  getDeviceStatusClass(device: DeviceAssignedByAdminResponse): string {
    return 'status-indicator-info';
  }

  drop(event: CdkDragDrop<Device[]>): void {
    if (event.previousContainer === event.container) {
      moveItemInArray(event.container.data, event.previousIndex, event.currentIndex);
    } else {
      transferArrayItem(event.previousContainer.data, event.container.data, event.previousIndex, event.currentIndex);

      this.applyClientSideFiltering();

      const movedDevice = event.container.data[event.currentIndex];
      if (event.container === event.previousContainer) {
        toast.info(`Đã sắp xếp lại thiết bị ${movedDevice.deviceName}`);
      } else {
        toast.info(
          event.container.data === this.selectedDevices
            ? `Đã thêm thiết bị ${movedDevice.deviceName} vào danh sách chọn`
            : `Đã xóa thiết bị ${movedDevice.deviceName} khỏi danh sách chọn`,
        );
      }
    }
  }

  getOrderStatusClass(status: string | undefined): string {
    if (!status) return 'status-indicator-muted';
    switch (status.toLowerCase()) {
      case 'pending':
        return 'status-indicator-warning';
      case 'completed':
        return 'status-indicator-success';
      case 'cancelled':
        return 'status-indicator-danger';
      default:
        return 'status-indicator-muted';
    }
  }

  getOrderStatusText(status: string | undefined): string {
    if (!status) return 'Không xác định';
    switch (status.toLowerCase()) {
      case 'pending':
        return 'Chờ xử lý';
      case 'completed':
        return 'Hoàn thành';
      case 'cancelled':
        return 'Đã hủy';
      default:
        return status;
    }
  }

  trackByDeviceId(index: number, device: Device): string {
    return device.deviceID;
  }

  assignMultipleDevices(): void {
    if (!this.selectedCustomer || this.selectedDevices.length === 0) {
      toast.error('Vui lòng chọn khách hàng và ít nhất một thiết bị để phân công');
      return;
    }

    const remainingQuota = this.selectedCustomer.totalDevicesLimit - this.selectedCustomer.currentAssignedDevices;
    if (this.selectedDevices.length > remainingQuota) {
      toast.error(`Không thể phân công. Chỉ còn ${remainingQuota} thiết bị trong giới hạn đơn hàng.`);
      return;
    }

    const requests: AssignDeviceToCustomerRequest[] = this.selectedDevices.map((device) => ({
      deviceId: device.deviceID,
      customerId: this.selectedCustomer!.userID,
      companyId: this.selectedCustomer!.companyID,
    }));

    this.loading = true;
    this.deviceService
      .assignDevicesToCustomer(requests)
      .pipe(
        finalize(() => {
          this.loading = false;
        }),
      )
      .subscribe({
        next: (response) => {
          if (response.success) {
            toast.success(`Đã phân công ${this.selectedDevices.length} thiết bị thành công`);

            this.availableDevices = this.availableDevices.filter(
              (device) => !this.selectedDevices.some((d) => d.deviceID === device.deviceID),
            );
            this.filteredAvailableDevices = [...this.availableDevices];

            if (this.selectedCustomer) {
              this.selectedCustomer.currentAssignedDevices += requests.length;

              this.customers = this.customers.map((c) =>
                c.userID === this.selectedCustomer!.userID
                  ? {
                      ...c,
                      currentAssignedDevices: this.selectedCustomer!.currentAssignedDevices,
                    }
                  : c,
              );
            }

            this.selectedDevices = [];
            this.loadAssignedDevices();
            this.showAvailableDevices = false;
          } else {
            toast.error(response.message || 'Lỗi khi phân công thiết bị');
          }
        },
        error: (error) => {
          console.error('Error assigning devices:', error);
          toast.error('Lỗi khi phân công thiết bị');
        },
      });
  }

  getSortIcon(column: string): string {
    if (this.sortConfig.column !== column) {
      return 'assets/icons/heroicons/outline/bars-arrow-up.svg';
    }
    return this.sortConfig.direction === 'asc'
      ? 'assets/icons/heroicons/outline/arrow-up.svg'
      : 'assets/icons/heroicons/outline/arrow-down.svg';
  }

  formatDate(date: Date | string | null | undefined): string {
    if (!date) return 'N/A';

    try {
      const d = new Date(date);
      return `${d.getDate().toString().padStart(2, '0')}/${(d.getMonth() + 1)
        .toString()
        .padStart(2, '0')}/${d.getFullYear()}`;
    } catch (error) {
      return 'N/A';
    }
  }

  getDeviceUsagePercentage(customer: CustomerSubscriptionInfo): number {
    if (!customer.totalDevicesLimit) return 0;
    return (customer.currentAssignedDevices / customer.totalDevicesLimit) * 100;
  }

  getProgressBarColorClass(customer: CustomerSubscriptionInfo): string {
    const percentage = this.getDeviceUsagePercentage(customer);
    if (percentage >= 90) return 'bg-red-500';
    if (percentage >= 70) return 'bg-yellow-500';
    return 'bg-emerald-500';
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
}
