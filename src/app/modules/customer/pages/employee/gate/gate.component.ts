import { Component, OnInit } from '@angular/core';
import {
  AbstractControl,
  FormArray,
  FormBuilder,
  FormGroup,
  ValidationErrors,
  ValidatorFn,
  Validators,
} from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { toast } from 'ngx-sonner';
import { debounceTime, distinctUntilChanged } from 'rxjs';
import { Gate, GateStatus } from 'src/app/core/models/gate.model';
import { GateService } from 'src/app/core/services/gate.service';
import { RoomResponse } from 'src/app/core/models/room.model';
import { RoomService } from 'src/app/core/services/room.service';
import { CustomerDeviceResponse } from 'src/app/modules/dashboard/models/device-response.model';
import { DeviceManagementService } from 'src/app/core/services/device-management.service';
import { AssignDeviceBatchRequest } from 'src/app/modules/dashboard/models/requests/device-requests.model';
import { AssignGateBatchRequest } from 'src/app/core/models/gate-request';
import { UnassignDeviceFromGateRequest } from 'src/app/core/models/gatedevice-request';

@Component({
  selector: 'app-gate',
  templateUrl: './gate.component.html',
  styleUrl: './gate.component.scss',
})
export class GateComponent implements OnInit {
  gates: Gate[] = [];
  filteredGates: Gate[] = [];
  devices: CustomerDeviceResponse[] = [];
  selectedDevice: CustomerDeviceResponse | null = null;

  rooms: RoomResponse[] = [];
  searchTerm: string = '';
  showFilters: boolean = false;
  filterConfig: any = {
    gateName: '',
    gateStatus: '',
  };

  gateStatusLabels: Record<GateStatus, string> = {
    [GateStatus.ACTIVE]: 'Hoạt động',
    [GateStatus.INACTIVE]: 'Không hoạt động',
    [GateStatus.MAINTENANCE]: 'Bảo trì',
  };

  isLoading: boolean = false;
  searchForm!: FormGroup;
  gateForm!: FormGroup;
  assignForm!: FormGroup;
  createGateForm!: FormGroup;
  assignDeviceForm!: FormGroup;
  unassignGateForm!: FormGroup;
  unassignDeviceForm!: FormGroup;
  activeTab: 'gates' | 'devices' = 'gates';

  // Pagination settings
  currentPage = 1;
  pageSize = 10;
  totalItems = 0;
  pageSizeOptions = [5, 10, 25];

  // Sorting settings
  sortColumn: string = '';
  sortDirection: 'asc' | 'desc' = 'asc';

  // Drawer state and selection
  drawerOpen = false;
  selectedGate: Gate | null = null;
  selectedGateId: string | null = null;
  selectedRoomForUnassign: any = null;
  selectedDeviceForUnassign: any = null;
  selectedInstallDate: Date | null = null;
  actualInstallDate: Date | null = null;
  assignedDeviceName = '';
  private deviceMap: Map<string, CustomerDeviceResponse> = new Map();
  selectedRoomId: string | null = null;
  deviceRoomMap = new Map<string, string>();
  isDevicesLoading = false;
  deviceSearchTerm = '';
  deviceStatusFilter: 'all' | 'assigned' | 'available' | 'maintenance' = 'all';
  filteredDevicesList: CustomerDeviceResponse[] = [];

  // Dialog states
  showCreateDialog = false;
  showUpdateDialog = false;
  showDeleteDialog = false;
  showAssignDialog = false;
  showAssignDeviceDialog = false;
  showInstallationNotification = false;
  showUnassignGateDialog = false;
  showUnassignDeviceDialog = false;
  showConfirmUnassignGateDialog = false;
  showConfirmUnassignDeviceDialog = false;
  showQuickAssignDialog = false;
  showDeviceDetailsDialog = false;
  quickAssignForm!: FormGroup;
  availableGates: Gate[] = [];
  deviceCurrentPage: number = 1;
  devicePageSize: number = 8;
  paginatedDevices: CustomerDeviceResponse[] = [];

  constructor(
    private gateService: GateService,
    private roomService: RoomService,
    private deviceService: DeviceManagementService,
    private route: ActivatedRoute,
    private fb: FormBuilder,
    private router: Router,
  ) {
    this.initializeForms();
  }

  private initializeForms(): void {
    this.searchForm = this.fb.group({
      searchTerm: [''],
    });

    this.gateForm = this.fb.group({
      gateName: ['', Validators.required],
      gateStatus: ['', Validators.required],
      model: ['', Validators.required],
      description: ['', Validators.required],
    });

    this.assignForm = this.fb.group({
      roomId: ['', Validators.required],
    });

    this.assignDeviceForm = this.fb.group({
      deviceId: ['', [Validators.required, this.deviceCompatibilityValidator()]],
      startDate: [new Date().toISOString().split('T')[0], Validators.required],
    });

    this.unassignGateForm = this.fb.group({});

    this.quickAssignForm = this.fb.group({
      gateId: ['', Validators.required],
      startDate: [new Date().toISOString().split('T')[0], Validators.required],
    });

    this.createGateForm = this.fb.group({
      gateName: ['', Validators.required],
      gateStatus: ['ACTIVE', Validators.required],
      model: ['', Validators.required],
      description: ['', Validators.required],
    });

    this.unassignDeviceForm = this.fb.group({});
  }

  ngOnInit(): void {
    this.setupSearch();
    this.loadData();
    this.loadRooms();
    this.loadDevices();
    this.loadAvailableGates();
  }

  setupSearch(): void {
    this.searchForm
      .get('searchTerm')
      ?.valueChanges.pipe(debounceTime(300), distinctUntilChanged())
      .subscribe((value) => {
        this.searchTerm = value;
        this.currentPage = 1;
        this.loadData();
      });
  }

  loadAvailableGates(): void {
    this.gateService.getPagedGates(1, 100, '', 'createdDate', 'desc').subscribe({
      next: (response) => {
        if (response.success) {
          this.availableGates = (response.data || []).filter(
            (gate) => gate.gateStatus === GateStatus.ACTIVE && gate.gateAssignments && gate.gateAssignments.length > 0,
          );
        }
      },
      error: (error) => {
        console.error('Lỗi khi tải danh sách cửa khả dụng:', error);
      },
    });
  }

  loadData(): void {
    this.isLoading = true;
    const searchTerm = this.searchTerm;

    this.gateService.getPagedGates(this.currentPage, this.pageSize, searchTerm, '', 'desc').subscribe({
      next: (response) => {
        if (response.success) {
          let filteredData = response.data || [];

          if (this.filterConfig.gateName) {
            filteredData = filteredData.filter((gate) =>
              gate.gateName.toLowerCase().includes(this.filterConfig.gateName.toLowerCase()),
            );
          }

          if (this.filterConfig.gateStatus) {
            filteredData = filteredData.filter(
              (gate) => gate.gateStatus.toLowerCase() === this.filterConfig.gateStatus.toLowerCase(),
            );
          }

          if (this.sortColumn) {
            filteredData.sort((a, b) => {
              let aValue = this.getSortValue(a, this.sortColumn);
              let bValue = this.getSortValue(b, this.sortColumn);

              if (typeof aValue === 'string' && typeof bValue === 'string') {
                aValue = aValue.toLowerCase();
                bValue = bValue.toLowerCase();
              }

              if (aValue === bValue) return 0;

              const compareResult = aValue < bValue ? -1 : 1;
              return this.sortDirection === 'asc' ? compareResult : -compareResult;
            });
          }

          this.gates = filteredData;
          this.filteredGates = filteredData;
          this.totalItems = response.totalCount;
        } else {
          toast.error(response.message || 'Đã có lỗi xảy ra khi tải danh sách cửa');
        }
        this.isLoading = false;
      },
      error: (error) => {
        console.error('Lỗi khi tải danh sách cửa:', error);
        toast.error('Đã có lỗi xảy ra khi tải danh sách cửa');
        this.isLoading = false;
      },
    });
  }

  loadRooms(): void {
    this.roomService.getPagedRooms(1, 100, '', 'roomNumber', 'asc').subscribe({
      next: (response) => {
        if (response.success) {
          this.rooms = response.data || [];
        } else {
          toast.error(response.message || 'Đã có lỗi xảy ra khi tải danh sách phòng');
        }
      },
      error: (error) => {
        console.error('Lỗi khi tải danh sách phòng:', error);
        toast.error('Đã có lỗi xảy ra khi tải danh sách phòng');
      },
    });
  }

  loadDevices(): void {
    this.isDevicesLoading = true;
    this.deviceService.getCustomerDevices().subscribe({
      next: (response) => {
        if (response.success) {
          this.devices = response.data || [];
          this.deviceMap.clear();
          this.devices.forEach((device) => this.deviceMap.set(device.id, device));
          this.filterDevices();
        } else {
          toast.error(response.message || 'Đã có lỗi xảy ra khi tải danh sách thiết bị');
        }
        this.isDevicesLoading = false;
      },
      error: (error) => {
        console.error('Lỗi khi tải danh sách thiết bị:', error);
        toast.error('Đã có lỗi xảy ra khi tải danh sách thiết bị');
        this.isDevicesLoading = false;
      },
    });
  }

  filterDevices(): void {
    let filtered = [...this.devices];

    if (this.deviceSearchTerm) {
      const term = this.deviceSearchTerm.toLowerCase();
      filtered = filtered.filter(
        (device) =>
          (device.deviceName && device.deviceName.toLowerCase().includes(term)) ||
          (device.model && device.model.toLowerCase().includes(term)),
      );
    }

    if (this.deviceStatusFilter === 'assigned') {
      filtered = filtered.filter((device) => !this.isDeviceAvailable(device) && device.status !== 'MAINTENANCE');
    } else if (this.deviceStatusFilter === 'available') {
      filtered = filtered.filter((device) => this.isDeviceAvailable(device) && device.status !== 'MAINTENANCE');
    } else if (this.deviceStatusFilter === 'maintenance') {
      filtered = filtered.filter((device) => device.status === 'MAINTENANCE');
    }

    this.filteredDevicesList = filtered;
    this.deviceCurrentPage = 1;
    this.updatePaginatedDevices();
  }

  getAssignedGateName(device: CustomerDeviceResponse): string {
    if (!device.gateAssignments || device.gateAssignments.length === 0) {
      return 'Không có';
    }

    const activeAssignment = device.gateAssignments.find((assignment) => {
      if (!assignment.endDate) return true;
      return new Date(assignment.endDate) > new Date();
    });

    if (!activeAssignment) return 'Không có';

    const gate = this.gates.find((g) => g.gateID === activeAssignment.gateId);
    return gate ? gate.gateName : 'Cửa không xác định';
  }

  refreshDevicesList(): void {
    this.loadDevices();
    toast.success('Đã làm mới danh sách thiết bị');
  }

  hasAvailableDevices(): boolean {
    return this.devices.some((device) => this.isDeviceAvailable(device));
  }

  getAvailableDevicesCount(): number {
    return this.devices.filter((device) => this.isDeviceAvailable(device)).length;
  }

  getAssignmentDates(device: CustomerDeviceResponse): string | null {
    if (!device.gateAssignments || device.gateAssignments.length === 0) {
      return null;
    }

    const activeAssignment = device.gateAssignments.find((assignment) => {
      if (!assignment.endDate) return true;
      return new Date(assignment.endDate) > new Date();
    });

    if (!activeAssignment || !activeAssignment.startDate) return null;

    const startDate = new Date(activeAssignment.startDate).toLocaleDateString('vi-VN');
    const endDate = activeAssignment.endDate
      ? new Date(activeAssignment.endDate).toLocaleDateString('vi-VN')
      : 'Vô thời hạn';

    return `${startDate} - ${endDate}`;
  }

  // Gate Info Methods
  getGateNameById(gateId: string): string {
    const gate = this.gates.find((g) => g.gateID === gateId);
    return gate ? gate.gateName : 'Không xác định';
  }

  getRoomInfoByGateId(gateId: string): string {
    const gate = this.gates.find((g) => g.gateID === gateId);
    if (!gate || !gate.gateAssignments || gate.gateAssignments.length === 0) {
      return 'Không xác định';
    }

    const roomAssignment = gate.gateAssignments[0];
    return `Phòng ${roomAssignment.roomNumber} - Tầng ${roomAssignment.floor}`;
  }

  // Device assignment methods
  selectDeviceToAssign(device: CustomerDeviceResponse): void {
    if (!this.isDeviceAvailable(device)) {
      toast.error('Thiết bị này đã được gắn vào cửa');
      return;
    }

    this.selectedDevice = device;

    this.quickAssignForm.patchValue({
      gateId: '',
      startDate: new Date().toISOString().split('T')[0],
    });

    this.showQuickAssignDialog = true;
  }

  viewDeviceDetails(device: CustomerDeviceResponse): void {
    this.selectedDevice = device;
    this.showDeviceDetailsDialog = true;
  }

  openDirectUnassignDeviceConfirm(deviceId: string, gateId: string): void {
    this.closeAllDialogs();

    const device = this.deviceMap.get(deviceId);
    if (!device) return;

    this.selectedDeviceForUnassign = {
      deviceId: deviceId,
      deviceName: device.deviceName || 'Thiết bị không xác định',
      model: device.model || 'Không có model',
      manufacturer: device.manufacturer || 'Không có thông tin',
      code: device.serialNumber || 'Không có mã',
    };

    const gate = this.gates.find((g) => g.gateID === gateId);
    if (gate) {
      this.selectedGate = gate;
    }

    this.showUnassignDeviceDialog = true;
  }

  assignSelectedDevice(): void {
    if (!this.quickAssignForm.valid || !this.selectedDevice) {
      return;
    }

    const formData = this.quickAssignForm.value;

    const selectedGate = this.availableGates.find((g) => g.gateID === formData.gateId);
    if (!selectedGate || !selectedGate.gateAssignments || selectedGate.gateAssignments.length === 0) {
      toast.error('Cửa này chưa được phân bổ cho phòng nào');
      return;
    }

    const assignRequest: AssignDeviceBatchRequest = {
      deviceID: this.selectedDevice.id,
      startDate: formData.startDate,
    };

    this.deviceService.assignDeviceBatchToGate(formData.gateId, [assignRequest]).subscribe({
      next: (response) => {
        if (response.success) {
          toast.success('Phân công thiết bị cho cửa thành công');
          this.showQuickAssignDialog = false;

          this.selectedInstallDate = new Date(formData.startDate);
          this.actualInstallDate = this.calculateActualInstallDate(this.selectedInstallDate);
          this.assignedDeviceName = this.selectedDevice?.deviceName || 'Thiết bị';

          this.showInstallationNotification = true;
          this.loadDevices();
          this.refreshGateData();
        } else {
          toast.error(response.message || 'Đã có lỗi xảy ra khi phân công thiết bị cho cửa');
        }
      },
      error: (error) => {
        console.error('Lỗi khi phân công thiết bị cho cửa:', error);
        this.handleErrorMessages(error);
      },
    });
  }

  setDeviceStatusFilter(status: 'all' | 'assigned' | 'available'): void {
    this.deviceStatusFilter = status;
    this.filterDevices();
  }

  isDeviceAvailable(device: CustomerDeviceResponse): boolean {
    if (device.status === 'MAINTENANCE') {
      return false;
    }

    if (!device.gateAssignments || device.gateAssignments.length === 0) {
      return true;
    }

    return !device.gateAssignments.some((assignment) => {
      if (!assignment.endDate) return true;
      return new Date(assignment.endDate) > new Date();
    });
  }

  getDeviceStatusDisplay(device: CustomerDeviceResponse): string {
    if (device.status === 'MAINTENANCE') {
      return 'Đang bảo trì';
    }

    if (!this.isDeviceAvailable(device)) {
      return 'Đã gắn';
    }

    return 'Khả dụng';
  }

  getDeviceStatusClass(device: CustomerDeviceResponse): string {
    if (device.status === 'MAINTENANCE') {
      return 'bg-yellow-50 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-400';
    }

    if (!this.isDeviceAvailable(device)) {
      return 'bg-blue-50 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400';
    }

    return 'bg-green-50 text-green-700 dark:bg-green-900/30 dark:text-green-400';
  }

  // Filter methods
  toggleFilters(): void {
    this.showFilters = !this.showFilters;
  }

  applyFilters(): void {
    this.currentPage = 1;
    this.loadData();
  }

  private getSortValue(gate: Gate, column: string): any {
    switch (column.toLowerCase()) {
      case 'gatename':
        return gate.gateName;
      case 'model':
        return gate.model;
      case 'gatestatus':
        return gate.gateStatus;
      case 'description':
        return gate.description;
      case 'code':
        return gate.code;
      case 'installdate':
        if (!gate.gateDevices || gate.gateDevices.length === 0) return null;
        return gate.gateDevices.reduce((latest, current) => {
          const currentDate = new Date(current.startDate);
          return latest > currentDate ? latest : currentDate;
        }, new Date(0));
      case 'expirationdate':
        if (!gate.gateDevices || gate.gateDevices.length === 0) return null;
        return gate.gateDevices.reduce((latest, current) => {
          const currentDate = new Date(current.endDate);
          return latest > currentDate ? latest : currentDate;
        }, new Date(0));
      case 'createddate':
        return gate.createdDate;
      default:
        return '';
    }
  }

  get devicesFormArray(): FormArray {
    return this.assignDeviceForm.get('devices') as FormArray;
  }

  get roomsFormArray(): FormArray {
    return this.assignForm.get('rooms') as FormArray;
  }

  addDevice(deviceId: string = ''): void {
    if (this.devicesFormArray.length >= 10) {
      toast.error('Bạn chỉ có thể thêm tối đa 10 thiết bị trong một lần phân bổ.');
      return;
    }
    const deviceForm = this.fb.group({
      deviceId: [deviceId, Validators.required],
    });
    this.devicesFormArray.push(deviceForm);
  }

  removeDevice(index: number): void {
    this.devicesFormArray.removeAt(index);
  }

  removeRoom(index: number): void {
    this.roomsFormArray.removeAt(index);
  }

  getDeviceStartDate(gate: Gate): string {
    if (!gate.gateDevices || gate.gateDevices.length === 0) {
      return 'Chưa có dữ liệu';
    }

    const latestStartDate = gate.gateDevices.reduce((latest, current) => {
      const currentDate = new Date(current.startDate);
      return latest > currentDate ? latest : currentDate;
    }, new Date(0));

    return latestStartDate.toISOString();
  }

  getDeviceEndDate(gate: Gate): string {
    if (!gate.gateDevices || gate.gateDevices.length === 0) {
      return 'Chưa có dữ liệu';
    }

    const latestEndDate = gate.gateDevices.reduce((latest, current) => {
      const currentDate = new Date(current.endDate);
      return latest > currentDate ? latest : currentDate;
    }, new Date(0));

    return latestEndDate.toISOString();
  }

  resetFilters(): void {
    this.filterConfig = {
      gateName: '',
      gateStatus: '',
    };
    this.loadData();
  }

  onPageChange(page: number): void {
    this.currentPage = page;
    this.loadData();
  }

  getTotalPages(): number {
    return Math.ceil(this.totalItems / this.pageSize);
  }

  onPageSizeChange(pageSize: number): void {
    this.pageSize = pageSize;
    this.currentPage = 1;
    this.loadData();
  }

  onSort(column: string): void {
    if (this.sortColumn === column) {
      this.sortDirection = this.sortDirection === 'asc' ? 'desc' : 'asc';
    } else {
      this.sortColumn = column;
      this.sortDirection = 'asc';
    }

    this.loadData();
  }

  getSortIcon(column: string): string {
    if (this.sortColumn !== column) {
      return 'sort';
    }
    return this.sortDirection === 'asc' ? 'sort-up' : 'sort-down';
  }

  getSelectedDevice(): CustomerDeviceResponse | undefined {
    const deviceId = this.assignDeviceForm.get('deviceId')?.value;
    if (!deviceId) return undefined;

    return this.devices.find((device) => device.id === deviceId);
  }

  getGateStatusLabel(status: GateStatus): string {
    return this.gateStatusLabels[status] || status;
  }

  selectGate(gate: Gate): void {
    if (!this.devices.length) {
      this.loadDevices();
    }
    this.selectedGate = gate;
    this.drawerOpen = true;
  }

  closeDrawer(): void {
    this.drawerOpen = false;
    setTimeout(() => {
      if (!this.drawerOpen) {
        this.selectedGate = null;
      }
    }, 300);
  }

  navigateToAccessLog(gate: Gate): void {
    this.router.navigate(['/my-organization/access-log'], { queryParams: { gateId: gate.gateID } });
  }

  openCreateDialog(): void {
    this.createGateForm.reset({
      gateName: '',
      gateStatus: 'ACTIVE',
      model: '',
      description: '',
    });
    this.showCreateDialog = true;
  }

  selectedRoomDetails: any = null;

  getRoomDetails(index: number): RoomResponse | undefined {
    const roomId = this.roomsFormArray.at(index).get('roomId')?.value;
    return this.rooms.find((room) => room.id === roomId);
  }

  onRoomSelect(event: Event): void {
    const roomId = (event.target as HTMLSelectElement).value;
    const selectedRoom = this.rooms.find((room) => room.id.toString() === roomId);
    if (selectedRoom) {
      this.selectedRoomDetails = {
        companyName: selectedRoom.companyName,
        organizationName: selectedRoom.organizationName,
      };
    } else {
      this.selectedRoomDetails = null;
    }
  }

  editGate(gate: Gate): void {
    this.selectedGate = gate;

    this.gateForm.reset();
    this.gateForm.patchValue({
      gateName: gate.gateName,
      gateStatus: gate.gateStatus,
      model: gate.model,
      description: gate.description,
    });

    this.showUpdateDialog = true;
  }

  openAssignDialog(): void {
    if (!this.selectedGate) return;

    this.assignForm.reset();
    this.showAssignDialog = true;
  }

  onDevicePageChange(page: number): void {
    this.deviceCurrentPage = page;
    this.updatePaginatedDevices();
  }

  onDevicePageSizeChange(pageSize: number): void {
    this.devicePageSize = pageSize;
    this.deviceCurrentPage = 1;
    this.updatePaginatedDevices();
  }

  getDeviceTotalPages(): number {
    return Math.ceil(this.filteredDevicesList.length / this.devicePageSize);
  }

  updatePaginatedDevices(): void {
    const startIndex = (this.deviceCurrentPage - 1) * this.devicePageSize;
    const endIndex = startIndex + this.devicePageSize;
    this.paginatedDevices = this.filteredDevicesList.slice(startIndex, endIndex);
  }

  openAssignDeviceDialog(gate: Gate): void {
    this.closeAllDialogs();
    this.selectedGate = gate;

    if (gate.gateStatus !== 'ACTIVE') {
      toast.error('Chỉ cửa ở trạng thái hoạt động mới có thể được phân bổ thiết bị');
      return;
    }

    if (!gate.gateAssignments || gate.gateAssignments.length === 0) {
      toast.error('Vui lòng phân bổ cửa cho phòng trước khi gắn thiết bị');
      return;
    }

    this.assignDeviceForm.reset({
      startDate: new Date().toISOString().split('T')[0],
    });

    this.loadDevices();

    this.showAssignDeviceDialog = true;
  }

  confirmDelete(gateId: string): void {
    this.selectedGateId = gateId;
    this.showDeleteDialog = true;
  }

  onSubmitCreate(): void {
    if (this.createGateForm.valid) {
      const gateData = {
        gateName: this.createGateForm.value.gateName,
        gateStatus: this.createGateForm.value.gateStatus,
        model: this.createGateForm.value.model,
        description: this.createGateForm.value.description,
      };

      this.createGate(gateData);
    } else {
      Object.keys(this.createGateForm.controls).forEach((key) => {
        const control = this.createGateForm.get(key);
        control?.markAsTouched();
      });
    }
  }

  onSubmitUpdate(): void {
    if (this.gateForm.valid && this.selectedGate) {
      const gateStatus = this.gateForm.value.gateStatus;

      const hasDeviceAssignments = this.selectedGate.gateDevices && this.selectedGate.gateDevices.length > 0;
      const hasRoomAssignments = this.selectedGate.gateAssignments && this.selectedGate.gateAssignments.length > 0;

      if ((gateStatus === 'INACTIVE' || gateStatus === 'MAINTENANCE') && (hasDeviceAssignments || hasRoomAssignments)) {
        const statusText = gateStatus === 'INACTIVE' ? 'không hoạt động' : 'bảo trì';
        toast.error(`Không thể đặt cửa ở trạng thái ${statusText} khi đã có phòng hoặc thiết bị được phân công`);
        return;
      }

      const gateData = {
        gateName: this.gateForm.value.gateName,
        gateStatus: gateStatus,
        model: this.gateForm.value.model,
        description: this.gateForm.value.description,
      };

      this.updateGate(this.selectedGate.gateID, gateData);
    } else {
      Object.keys(this.gateForm.controls).forEach((key) => {
        const control = this.gateForm.get(key);
        control?.markAsTouched();
      });
    }
  }

  onSubmitAssign(): void {
    if (this.assignForm.valid && this.selectedGate) {
      const formData = this.assignForm.value;

      const assignRequest: AssignGateBatchRequest = {
        roomID: formData.roomId,
      };

      this.gateService.assignGateBatch(this.selectedGate.gateID, [assignRequest]).subscribe({
        next: (response) => {
          if (response.success) {
            toast.success('Phân công cửa cho phòng thành công');
            this.loadData();
            this.showAssignDialog = false;
            this.refreshGateData();
          } else {
            toast.error(response.message || 'Đã có lỗi xảy ra khi phân công cửa cho phòng');
          }
          this.isLoading = false;
        },
        error: (error) => {
          console.error('Lỗi khi phân công cửa cho phòng:', error);
          this.handleErrorMessages(error);
          this.isLoading = false;
        },
      });
    } else {
      Object.keys(this.assignForm.controls).forEach((key) => {
        const control = this.assignForm.get(key);
        control?.markAsTouched();
      });
    }
  }

  calculateActualInstallDate(selectedDate: Date): Date {
    const actualDate = new Date(selectedDate);
    actualDate.setDate(actualDate.getDate() + 3);
    return actualDate;
  }

  formatInstallationDate(date: Date | null): string {
    if (!date) return '';
    return date.toLocaleDateString('vi-VN', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    });
  }

  onSubmitAssignDevice(): void {
    if (this.assignDeviceForm.valid && this.selectedGate) {
      if (!this.selectedGate.gateAssignments || this.selectedGate.gateAssignments.length === 0) {
        toast.error('Vui lòng phân bổ cửa cho phòng trước khi gắn thiết bị');
        return;
      }

      const formData = this.assignDeviceForm.value;
      const compatibleDevices = this.getCompatibleDevices();

      if (compatibleDevices.length === 0) {
        toast.error('Không có thiết bị tương thích để gắn vào cửa');
        return;
      }

      const selectedDevice = compatibleDevices.find((d) => d.id === formData.deviceId);
      if (!selectedDevice) {
        toast.error('Vui lòng chọn một thiết bị hợp lệ');
        return;
      }

      const assignRequest: AssignDeviceBatchRequest = {
        deviceID: formData.deviceId,
        startDate: formData.startDate,
      };

      this.deviceService.assignDeviceBatchToGate(this.selectedGate.gateID, [assignRequest]).subscribe({
        next: (response) => {
          if (response.success) {
            toast.success('Phân công thiết bị cho cửa thành công');
            this.closeAllDialogs();
            this.selectedInstallDate = new Date(formData.startDate);
            this.actualInstallDate = this.calculateActualInstallDate(this.selectedInstallDate);
            this.assignedDeviceName = selectedDevice.deviceName || 'Thiết bị';

            this.showInstallationNotification = true;
            this.loadDevices();
            this.refreshGateData();
          } else {
            toast.error(response.message || 'Đã có lỗi xảy ra khi phân công thiết bị cho cửa');
          }
        },
        error: (error) => {
          console.error('Lỗi khi phân công thiết bị cho cửa:', error);
          this.handleErrorMessages(error);
        },
      });
    } else {
      Object.keys(this.assignDeviceForm.controls).forEach((key) => {
        const control = this.assignDeviceForm.get(key);
        control?.markAsTouched();
      });
    }
  }

  private refreshGateData(): void {
    if (this.selectedGate) {
      const gateId = this.selectedGate.gateID;
      this.gateService.getGateById(gateId).subscribe({
        next: (gateResponse) => {
          if (gateResponse.success) {
            this.selectedGate = gateResponse.data;
            this.gates = this.gates.map((gate) => {
              if (gate.gateID === gateId) {
                return gateResponse.data;
              }
              return gate;
            });
            this.filteredGates = this.gates;
            this.loadData();
          }
        },
        error: (error) => {
          console.error('Lỗi khi tải lại thông tin cửa:', error);
          this.loadData();
        },
      });
    }
  }

  closeInstallationNotification(): void {
    this.showInstallationNotification = false;
  }

  confirmDeleteGate(): void {
    if (this.selectedGateId) {
      this.deleteGate(this.selectedGateId);
    }
    this.showDeleteDialog = false;
  }

  createGate(gateData: any): void {
    this.isLoading = true;
    this.gateService.createGate(gateData).subscribe({
      next: (response) => {
        if (response.success) {
          toast.success('Tạo cửa thành công');
          this.currentPage = 1;
          this.sortColumn = 'createdDate';
          this.sortDirection = 'desc';
          this.loadData();
          this.showCreateDialog = false;

          this.gateForm.reset();
          this.createGateForm.reset({
            gateName: '',
            gateStatus: 'ACTIVE',
            model: '',
            description: '',
          });
        } else {
          toast.error(response.message || 'Đã có lỗi xảy ra khi tạo cửa');
        }
        this.isLoading = false;
      },
      error: (error) => {
        console.error('Lỗi khi tạo cửa:', error);
        this.handleErrorMessages(error);
        this.isLoading = false;
      },
    });
  }

  updateGate(gateId: string, gateData: any): void {
    this.isLoading = true;
    this.gateService.updateGate(gateId, gateData).subscribe({
      next: (response) => {
        if (response.success) {
          toast.success('Cập nhật cửa thành công');
          this.loadData();
          this.showUpdateDialog = false;
          if (this.selectedGate && this.selectedGate.gateID === gateId) {
            this.selectedGate = {
              ...this.selectedGate,
              gateName: gateData.gateName,
              gateStatus: gateData.gateStatus,
              model: gateData.model,
              description: gateData.description,
            };
          }
        } else {
          toast.error(response.message || 'Đã có lỗi xảy ra khi cập nhật cửa');
        }
        this.isLoading = false;
      },
      error: (error) => {
        console.error('Lỗi khi cập nhật cửa:', error);
        this.handleErrorMessages(error);
        this.isLoading = false;
      },
    });
  }

  deleteGate(gateId: string): void {
    this.isLoading = true;
    this.gateService.deleteGate(gateId).subscribe({
      next: (response) => {
        if (response.success) {
          toast.success('Xóa cửa thành công');
          this.loadData();

          if (this.selectedGate && this.selectedGate.gateID === gateId) {
            this.closeDrawer();
          }
        } else {
          toast.error(response.message || 'Đã có lỗi xảy ra khi xóa cửa');
        }
        this.isLoading = false;
      },
      error: (error) => {
        console.error('Lỗi khi xóa cửa:', error);
        this.handleErrorMessages(error);
        this.isLoading = false;
      },
    });
  }

  assignGatesToRoom(gateId: string, assignRequests: any[]): void {
    this.isLoading = true;
    this.gateService.assignGateBatch(gateId, assignRequests).subscribe({
      next: (response) => {
        if (response.success) {
          toast.success('Phân công cửa thành công');
          this.loadData();
          this.showAssignDialog = false;

          if (this.selectedGate && this.selectedGate.gateID === gateId) {
            this.gateService.getGateById(gateId).subscribe({
              next: (gateResponse) => {
                if (gateResponse.success) {
                  this.selectedGate = gateResponse.data;
                }
              },
            });
          }
        } else {
          toast.error(response.message || 'Đã có lỗi xảy ra khi phân công cửa');
        }
        this.isLoading = false;
      },
      error: (error) => {
        console.error('Lỗi khi phân công cửa:', error);
        this.handleErrorMessages(error);
        this.isLoading = false;
      },
    });
  }

  unassignGateFromRoom(gateId: string, roomId: string): void {
    this.isLoading = true;

    const request = {
      gateId: gateId,
      roomId: roomId,
    };

    this.gateService.unassignGateFromRoom(request).subscribe({
      next: (response) => {
        if (response.success) {
          toast.success('Gỡ bỏ cửa khỏi phòng thành công');

          if (this.selectedGate && this.selectedGate.gateID === gateId) {
            this.gateService.getGateById(gateId).subscribe({
              next: (gateResponse) => {
                if (gateResponse.success) {
                  this.selectedGate = gateResponse.data;
                }
              },
            });
          }

          this.loadData();

          this.showConfirmUnassignGateDialog = false;
          this.selectedRoomForUnassign = null;
        } else {
          toast.error(response.message || 'Đã có lỗi xảy ra khi gỡ bỏ cửa khỏi phòng');
        }
        this.isLoading = false;
      },
      error: (error) => {
        console.error('Lỗi khi gỡ bỏ cửa khỏi phòng:', error);
        this.handleErrorMessages(error);
        this.isLoading = false;
        this.showConfirmUnassignGateDialog = false;
      },
    });
  }

  getCompatibleDevices(): CustomerDeviceResponse[] {
    if (!this.selectedGate || !this.selectedGate.gateAssignments || this.selectedGate.gateAssignments.length === 0) {
      toast.error('Vui lòng phân bổ cửa cho phòng trước khi gắn thiết bị');
      return [];
    }

    const assignedRoom = this.selectedGate.gateAssignments[0];
    const roomId = assignedRoom.roomID.toString();

    const roomDetails = this.rooms.find((room) => room.id.toString() === roomId);

    const correctCompanyId = roomDetails?.companyID;

    return this.devices.filter((device) => {
      const companyMatch = device.companyId?.toString() === correctCompanyId?.toString();

      const isAssignedToOtherGate =
        device.gateAssignments &&
        device.gateAssignments.some((assignment) => {
          if (assignment.gateId !== this.selectedGate?.gateID) {
            if (!assignment.endDate) return true;
            return new Date(assignment.endDate) > new Date();
          }
          return false;
        });

      const isAssignedToCurrentGate =
        device.gateAssignments &&
        device.gateAssignments.some((assignment) => {
          if (assignment.gateId === this.selectedGate?.gateID) {
            if (!assignment.endDate) return true;
            return new Date(assignment.endDate) > new Date();
          }
          return false;
        });

      return companyMatch && !isAssignedToOtherGate && !isAssignedToCurrentGate;
    });
  }

  assignDeviceToGate(gateId: string, assignBatchRequest: AssignDeviceBatchRequest[]): void {
    this.isLoading = true;
    this.deviceService.assignDeviceBatchToGate(gateId, assignBatchRequest).subscribe({
      next: (response) => {
        if (response.success) {
          toast.success(`Phân công thiết bị cho cửa thành công`);
          this.loadDevices();
          this.showAssignDeviceDialog = false;

          if (this.selectedGate) {
            this.gateService.getGateById(gateId).subscribe({
              next: (gateResponse) => {
                if (gateResponse.success) {
                  this.selectedGate = gateResponse.data;

                  const updatedGates = this.gates.map((gate) => {
                    if (gate.gateID === gateId) {
                      return gateResponse.data;
                    }
                    return gate;
                  });

                  this.gates = updatedGates;
                  this.filteredGates = updatedGates;

                  this.loadData();
                }
              },
              error: (error) => {
                console.error('Lỗi khi tải lại thông tin cửa:', error);
              },
            });
          }
        } else {
          toast.error(response.message || 'Đã có lỗi xảy ra khi phân công thiết bị cho cửa');
        }
        this.isLoading = false;
      },
      error: (error) => {
        console.error('Lỗi khi phân công thiết bị cho cửa:', error);
        this.handleErrorMessages(error);
        this.isLoading = false;
      },
    });
  }

  unassignDeviceFromGate(deviceId: string, gateId: string): void {
    this.isLoading = true;

    const request: UnassignDeviceFromGateRequest = {
      deviceId: deviceId,
      gateId: gateId,
    };

    const deviceName = this.selectedDeviceForUnassign?.deviceName || 'thiết bị';

    this.deviceService.unassignDeviceFromGate(request).subscribe({
      next: (response) => {
        if (response.success) {
          toast.success(`Gỡ bỏ ${deviceName} khỏi cửa thành công`);

          this.loadDevices();

          if (this.selectedGate && this.selectedGate.gateID === gateId) {
            this.gateService.getGateById(gateId).subscribe({
              next: (gateResponse) => {
                if (gateResponse.success) {
                  this.selectedGate = gateResponse.data;

                  const index = this.gates.findIndex((g) => g.gateID === gateId);
                  if (index !== -1) {
                    this.gates[index] = gateResponse.data;
                    this.filteredGates = [...this.gates];
                  }

                  this.loadData();
                }
              },
              error: (error) => {
                console.error('Lỗi khi tải lại thông tin cửa:', error);
                this.loadData();
              },
            });
          } else {
            this.loadData();
          }

          this.showConfirmUnassignDeviceDialog = false;
          this.selectedDeviceForUnassign = null;
        } else {
          toast.error(response.message || 'Đã có lỗi xảy ra khi gỡ bỏ thiết bị khỏi cửa');
          this.loadData();
        }
        this.isLoading = false;
      },
      error: (error) => {
        console.error('Lỗi khi gỡ bỏ thiết bị khỏi cửa:', error);
        this.handleErrorMessages(error);
        this.isLoading = false;
        this.showConfirmUnassignDeviceDialog = false;

        this.loadData();
      },
    });
  }

  openUnassignGateDialog(room: any): void {
    this.closeAllDialogs();
    if (!this.selectedGate) return;

    this.selectedRoomForUnassign = room;
    this.showUnassignGateDialog = true;
  }

  confirmUnassignGate(): void {
    this.showUnassignGateDialog = false;
    this.showConfirmUnassignGateDialog = true;
  }

  openUnassignDeviceDialog(device: any): void {
    this.closeAllDialogs();
    if (!this.selectedGate) return;

    this.selectedDeviceForUnassign = {
      deviceId: device.deviceId,
      deviceName: device.deviceName || device.gateName || 'Unknown Device',
      model: device.model || 'Unknown Model',
    };

    this.unassignDeviceForm.reset();

    this.showUnassignDeviceDialog = true;
  }

  getDeviceModel(deviceId: string): string {
    const device = this.deviceMap.get(deviceId);
    return device?.model || 'Không có thông tin';
  }

  confirmUnassignDevice(): void {
    this.showUnassignDeviceDialog = false;
    this.showConfirmUnassignDeviceDialog = true;
  }

  isQuantityExceedingAvailable(index: number): boolean {
    const deviceFormGroup = this.devicesFormArray.at(index);
    const deviceId = deviceFormGroup.get('deviceId')?.value;

    if (!deviceId) {
      return false;
    }

    return true;
  }

  roomDuplicateValidator(): ValidatorFn {
    return (control: AbstractControl): ValidationErrors | null => {
      const rooms = control.value as { roomId: string; quantity: number }[];
      const roomIds = rooms.map((room) => room.roomId);
      const hasDuplicates = roomIds.some((roomId, index) => roomId && roomIds.indexOf(roomId) !== index);
      return hasDuplicates ? { duplicateRooms: true } : null;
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

  isGateInstalled(gate: Gate): boolean {
    return (gate.gateDevices || []).length > 0;
  }

  private deviceCompatibilityValidator(): ValidatorFn {
    return (control: AbstractControl): ValidationErrors | null => {
      if (!this.selectedGate || !this.selectedGate.gateAssignments || this.selectedGate.gateAssignments.length === 0) {
        return { roomRequired: true };
      }

      const compatibleDevices = this.getCompatibleDevices();
      const selectedDeviceId = control.value;

      if (!selectedDeviceId) {
        return { required: true };
      }

      const isCompatible = compatibleDevices.some((device) => device.id === selectedDeviceId);

      return isCompatible ? null : { incompatibleDevice: true };
    };
  }

  private closeAllDialogs(): void {
    this.showCreateDialog = false;
    this.showUpdateDialog = false;
    this.showDeleteDialog = false;
    this.showAssignDialog = false;
    this.showAssignDeviceDialog = false;
    this.showUnassignGateDialog = false;
    this.showUnassignDeviceDialog = false;
    this.showConfirmUnassignGateDialog = false;
    this.showConfirmUnassignDeviceDialog = false;
    this.showQuickAssignDialog = false;
    this.showDeviceDetailsDialog = false;
    this.showInstallationNotification = false;
  }
}
