import { Component, OnInit } from '@angular/core';
import { AbstractControl, FormArray, FormBuilder, FormGroup, ValidationErrors, ValidatorFn, Validators } from '@angular/forms';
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

@Component({
  selector: 'app-gate',
  templateUrl: './gate.component.html',
  styleUrl: './gate.component.scss'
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
    gateStatus: ''
  };

  gateStatusLabels: Record<GateStatus, string> = {
    [GateStatus.ACTIVE]: 'Hoạt động',
    [GateStatus.INACTIVE]: 'Không hoạt động',
    [GateStatus.MAINTENANCE]: 'Bảo trì'
  };

  isLoading: boolean = false;
  searchForm!: FormGroup;
  gateForm!: FormGroup;
  assignForm!: FormGroup;
  assignDeviceForm!: FormGroup;
  unassignGateForm!: FormGroup;
  unassignDeviceForm!: FormGroup;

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

  constructor(
    private gateService: GateService,
    private roomService: RoomService,
    private deviceService: DeviceManagementService,
    private route: ActivatedRoute,
    private fb: FormBuilder,
    private router: Router
  ) {
    this.initializeForms();
  }

  private initializeForms(): void {
    this.searchForm = this.fb.group({
      searchTerm: ['']
    });

    this.gateForm = this.fb.group({
      gateName: ['', Validators.required],
      gateStatus: ['', Validators.required],
      model: ['', Validators.required],
      totalQuantity: ['', [Validators.required, Validators.min(1)]]
    });

    this.assignForm = this.fb.group({
      rooms: this.fb.array([], { validators: this.roomDuplicateValidator() }),
    });

    this.assignDeviceForm = this.fb.group({
      devices: this.fb.array([]),
      gateId: ['', Validators.required],
      startDate: [new Date().toISOString().split('T')[0], Validators.required],
    });

    this.unassignGateForm = this.fb.group({
      quantity: [1, [Validators.required, Validators.min(1)]]
    });

    this.unassignDeviceForm = this.fb.group({
      quantity: [1, [Validators.required, Validators.min(1)]]
    });
  }

  ngOnInit(): void {
    this.setupSearch();
    this.loadData();
    this.loadRooms();
    this.loadDevices();
  }

  setupSearch(): void {
    this.searchForm.get('searchTerm')?.valueChanges
      .pipe(
        debounceTime(300),
        distinctUntilChanged()
      )
      .subscribe((value) => {
        this.searchTerm = value;
        this.currentPage = 1;
        this.loadData();
      });
  }

  loadData(): void {
    this.isLoading = true;
    const searchTerm = this.searchTerm;

    // Start with the full list of gates from the API response
    this.gateService.getPagedGates(
      this.currentPage,
      this.pageSize,
      searchTerm,
      '', // No backend sorting
      'desc'
    ).subscribe({
      next: (response) => {
        if (response.success) {
          let filteredData = response.data || [];

          // Apply name filter
          if (this.filterConfig.gateName) {
            filteredData = filteredData.filter(gate =>
              gate.gateName.toLowerCase().includes(this.filterConfig.gateName.toLowerCase())
            );
          }

          // Apply status filter
          if (this.filterConfig.gateStatus) {
            filteredData = filteredData.filter(gate =>
              gate.gateStatus.toLowerCase() === this.filterConfig.gateStatus.toLowerCase()
            );
          }

          // Frontend sorting
          if (this.sortColumn) {
            filteredData.sort((a, b) => {
              let aValue = this.getSortValue(a, this.sortColumn);
              let bValue = this.getSortValue(b, this.sortColumn);

              // Handle case-insensitive string comparison
              if (typeof aValue === 'string' && typeof bValue === 'string') {
                aValue = aValue.toLowerCase();
                bValue = bValue.toLowerCase();
              }

              // Compare values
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
      }
    });
  }

  loadRooms(): void {
    this.roomService.getPagedRooms(
      1,
      100,
      '',
      'roomNumber',
      'asc'
    ).subscribe({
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
      }
    });
  }

  loadDevices(): void {
    this.deviceService.getCustomerDevices().subscribe({
      next: (response) => {
        if (response.success) {
          this.devices = response.data || [];
          this.deviceMap.clear();
          this.devices.forEach(device => this.deviceMap.set(device.id, device));
        } else {
          toast.error(response.message || 'Đã có lỗi xảy ra khi tải danh sách thiết bị');
        }
      },
      error: (error) => {
        console.error('Lỗi khi tải danh sách thiết bị:', error);
        toast.error('Đã có lỗi xảy ra khi tải danh sách thiết bị');
      }
    });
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
      case 'totalquantity':
        return gate.totalQuantity;
      case 'totalassigned':
        return gate.totalAssigned;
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

  addDevice(deviceId: string = '', quantity: number = 1): void {
    if (this.devicesFormArray.length >= 10) {
      toast.error('Bạn chỉ có thể thêm tối đa 10 thiết bị trong một lần phân bổ.');
      return;
    }
    const deviceForm = this.fb.group({
      deviceId: [deviceId, Validators.required],
      quantity: [quantity, [Validators.required, Validators.min(1)]],
    }, { validators: this.quantityValidator() });
    this.devicesFormArray.push(deviceForm);
  }

  quantityValidator(): ValidatorFn {
    return (control: AbstractControl): ValidationErrors | null => {
      const deviceId = control.get('deviceId')?.value;
      const quantity = control.get('quantity')?.value;

      if (!deviceId || !quantity) {
        return null;
      }

      const selectedDevice = this.deviceMap.get(deviceId);
      const availableQuantity = selectedDevice?.availableQuantity || 0;

      return quantity > availableQuantity ? { quantityExceedsAvailable: true } : null;
    };
  }

  removeDevice(index: number): void {
    this.devicesFormArray.removeAt(index);
  }

  addRoom(roomId: string = '', quantity: number = 1): void {
    if (this.roomsFormArray.length >= 10) {
      toast.error('Bạn chỉ có thể thêm tối đa 10 phòng trong một lần phân bổ.');
      return;
    }
    const roomForm = this.fb.group({
      roomId: [roomId, Validators.required],
      quantity: [quantity, [Validators.required, Validators.min(1)]],
    }, { validators: this.roomQuantityValidator() });
    this.roomsFormArray.push(roomForm);
  }

  removeRoom(index: number): void {
    this.roomsFormArray.removeAt(index);
  }

  roomQuantityValidator(): ValidatorFn {
    return (control: AbstractControl): ValidationErrors | null => {
      const quantity = control.get('quantity')?.value;

      if (!quantity || !this.selectedGate) {
        return null;
      }

      const totalAssigned = this.roomsFormArray.controls.reduce((sum, roomControl) => {
        return sum + (roomControl.get('quantity')?.value || 0);
      }, 0);

      const availableQuantity = this.selectedGate.totalQuantity - this.selectedGate.totalAssigned;

      return totalAssigned > availableQuantity ? { quantityExceedsAvailable: true } : null;
    };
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
      gateStatus: ''
    };
    this.loadData();
  }

  // Pagination methods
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

  // Sorting methods
  onSort(column: string): void {
    if (this.sortColumn === column) {
      this.sortDirection = this.sortDirection === 'asc' ? 'desc' : 'asc';
    } else {
      this.sortColumn = column;
      this.sortDirection = 'asc';
    }

    // Reload data with new sorting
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

    return this.devices.find(device => device.id === deviceId);
  }

  getGateStatusLabel(status: GateStatus): string {
    return this.gateStatusLabels[status] || status;
  }

  // Drawer Management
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

  // Navigation
  navigateToAccessLog(gate: Gate): void {
    this.router.navigate(['/my-organization/access-log'], { queryParams: { gateId: gate.gateID } });
  }

  // Dialog Management
  openCreateDialog(): void {
    this.gateForm.reset();

    this.gateForm.patchValue({
      gateStatus: 'ACTIVE'
    });

    this.showCreateDialog = true;
  }

  selectedRoomDetails: any = null;

  getRoomDetails(index: number): RoomResponse | undefined {
    const roomId = this.roomsFormArray.at(index).get('roomId')?.value;
    return this.rooms.find(room => room.id === roomId);
  }

  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  onRoomSelect(event: Event, index: number): void {
    const roomId = (event.target as HTMLSelectElement).value;
    const selectedRoom = this.rooms.find(room => room.id.toString() === roomId);
    if (selectedRoom) {
      this.selectedRoomDetails = {
        companyName: selectedRoom.companyName,
        organizationName: selectedRoom.organizationName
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
      totalQuantity: gate.totalQuantity
    });

    this.showUpdateDialog = true;
  }

  openAssignDialog(): void {
    if (!this.selectedGate) return;

    this.assignForm.reset();
    this.roomsFormArray.clear();
    this.addRoom(); // Add one room assignment by default
    this.showAssignDialog = true;
  }

  openAssignDeviceDialog(gate: Gate): void {
    this.selectedGate = gate;

    if (gate.gateStatus !== 'ACTIVE') {
      toast.error('Chỉ cửa ở trạng thái hoạt động mới có thể được phân bổ thiết bị');
      return;
    }

    this.assignDeviceForm.reset();
    this.loadDevices();

    const today = new Date();
    this.assignDeviceForm.patchValue({
      gateId: gate.gateID,
      startDate: today.toISOString().split('T')[0],
    });

    // Clear the FormArray and add one empty device
    this.devicesFormArray.clear();
    this.addDevice();

    this.showAssignDeviceDialog = true;
  }

  confirmDelete(gateId: string): void {
    this.selectedGateId = gateId;
    this.showDeleteDialog = true;
  }

  // Form Submissions
  onSubmitCreate(): void {
    if (this.gateForm.valid) {
      const gateData = {
        gateName: this.gateForm.value.gateName,
        gateStatus: this.gateForm.value.gateStatus,
        model: this.gateForm.value.model,
        quantity: this.gateForm.value.totalQuantity
      };

      this.createGate(gateData);
    } else {
      Object.keys(this.gateForm.controls).forEach(key => {
        const control = this.gateForm.get(key);
        control?.markAsTouched();
      });
    }
  }

  onSubmitUpdate(): void {
    if (this.gateForm.valid && this.selectedGate) {
      if (this.gateForm.value.totalQuantity < this.selectedGate.totalAssigned) {
        toast.error(`Không thể giảm số lượng xuống dưới số lượng đã được phân công (${this.selectedGate.totalAssigned})`);
        return;
      }

      if (this.gateForm.value.gateStatus === 'MAINTENANCE' && this.selectedGate.totalAssigned > 0) {
        toast.error('Không thể đặt cửa ở trạng thái bảo trì khi đã có đơn vị được phân công');
        return;
      }

      const gateData = {
        gateName: this.gateForm.value.gateName,
        gateStatus: this.gateForm.value.gateStatus,
        model: this.gateForm.value.model,
        quantity: this.gateForm.value.totalQuantity
      };

      this.updateGate(this.selectedGate.gateID, gateData);
    } else {
      Object.keys(this.gateForm.controls).forEach(key => {
        const control = this.gateForm.get(key);
        control?.markAsTouched();
      });
    }
  }

  onSubmitAssign(): void {
    if (this.assignForm.valid && this.selectedGate) {
      const formData = this.assignForm.value;

      // Create the list of AssignGateBatchRequest
      const assignRequests: AssignGateBatchRequest[] = formData.rooms.map((room: any) => ({
        roomID: room.roomId,
        quantity: room.quantity,
      }));

      if (assignRequests.length === 0) {
        toast.error('Không có phòng nào được chọn để phân bổ');
        return;
      }

      // Call the API to assign the gate to multiple rooms
      this.gateService.assignGateBatch(this.selectedGate.gateID, assignRequests).subscribe({
        next: (response) => {
          if (response.success) {
            toast.success('Phân công cửa cho các phòng thành công');
            this.loadData();
            this.showAssignDialog = false;

            // Refresh the selected gate's data
            if (this.selectedGate) {
              this.gateService.getGateById(this.selectedGate.gateID).subscribe({
                next: (gateResponse) => {
                  if (gateResponse.success) {
                    this.selectedGate = gateResponse.data;

                    // Update the gate in the table
                    const updatedGates = this.gates.map(gate => {
                      if (gate.gateID === this.selectedGate?.gateID) {
                        return gateResponse.data;
                      }
                      return gate;
                    });

                    this.gates = updatedGates;
                    this.filteredGates = updatedGates;
                  }
                },
                error: (error) => {
                  console.error('Lỗi khi tải lại thông tin cửa:', error);
                }
              });
            }
          } else {
            toast.error(response.message || 'Đã có lỗi xảy ra khi phân công cửa cho các phòng');
          }
          this.isLoading = false;
        },
        error: (error) => {
          console.error('Lỗi khi phân công cửa cho các phòng:', error);
          this.handleErrorMessages(error);
          this.isLoading = false;
        }
      });
    } else {
      Object.keys(this.assignForm.controls).forEach(key => {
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
      day: 'numeric'
    });
  }

  onSubmitAssignDevice(): void {
    if (this.assignDeviceForm.valid && this.selectedGate) {
      const formData = this.assignDeviceForm.value;

      const assignRequests: AssignDeviceBatchRequest[] = formData.devices.map((device: any) => ({
        deviceId: device.deviceId,
        quantity: device.quantity,
        startDate: formData.startDate,
      }));

      if (assignRequests.length === 0) {
        toast.error('Không có thiết bị nào được chọn để phân bổ');
        return;
      }

      this.deviceService.assignDeviceBatchToGate(this.selectedGate.gateID, assignRequests).subscribe({
        next: (response) => {
          if (response.success) {
            toast.success('Phân công thiết bị cho cửa thành công');
            this.showAssignDeviceDialog = false;

            this.selectedInstallDate = new Date(formData.startDate);
            this.actualInstallDate = this.calculateActualInstallDate(this.selectedInstallDate);

            const deviceIds = formData.devices.map((device: any) => device.deviceId);
            const deviceNames = deviceIds.map((id: string) => {
              const device = this.getCompatibleDevices().find(d => d.id === id);
              return device ? device.deviceName : 'Thiết bị';
            });

            this.assignedDeviceName = deviceNames.length > 1
              ? deviceNames.join(', ')
              : deviceNames[0] || 'Thiết bị';

            this.showInstallationNotification = true;

            this.loadDevices();
            this.loadData();

            // Làm mới dữ liệu cổng
            if (this.selectedGate) {
              const gateId = this.selectedGate.gateID;
              this.gateService.getGateById(gateId).subscribe({
                next: (gateResponse) => {
                  if (gateResponse.success) {
                    this.selectedGate = gateResponse.data;

                    const updatedGates = this.gates.map(gate => {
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
                }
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
        }
      });
    } else {
      Object.keys(this.assignDeviceForm.controls).forEach(key => {
        const control = this.assignDeviceForm.get(key);
        control?.markAsTouched();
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
        } else {
          toast.error(response.message || 'Đã có lỗi xảy ra khi tạo cửa');
        }
        this.isLoading = false;
      },
      error: (error) => {
        console.error('Lỗi khi tạo cửa:', error);
        this.handleErrorMessages(error);
        this.isLoading = false;
      }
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
              totalQuantity: gateData.quantity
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
      }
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
      }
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
              }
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
      }
    });
  }

  unassignGateFromRoom(gateId: string, roomId: string, quantity: number): void {
    this.isLoading = true;

    const request = {
      gateId: gateId,
      roomId: roomId,
      quantity: quantity
    };

    this.gateService.unassignGateFromRoom(request).subscribe({
      next: (response) => {
        if (response.success) {
          toast.success('Gỡ bỏ cửa khỏi phòng thành công');

          // Cập nhật lại thông tin cửa
          if (this.selectedGate && this.selectedGate.gateID === gateId) {
            this.gateService.getGateById(gateId).subscribe({
              next: (gateResponse) => {
                if (gateResponse.success) {
                  this.selectedGate = gateResponse.data;
                }
              }
            });
          }

          // Refresh the gate list to update the table
          this.loadData();

          // Close dialogs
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
      }
    });
  }

  getCompatibleDevices(): CustomerDeviceResponse[] {
    if (!this.selectedGate || !this.selectedGate.companyID) {
      return this.devices;
    }

    return this.devices.filter(
      device => device.companyId === this.selectedGate?.companyID
    );
  }

  assignDeviceToGate(gateId: string, assignBatchRequest: AssignDeviceBatchRequest[]): void {
    this.isLoading = true;
    this.deviceService.assignDeviceBatchToGate(gateId, assignBatchRequest).subscribe({
      next: (response) => {
        if (response.success) {
          toast.success(`Phân công thiết bị cho cửa thành công`);
          this.loadDevices();
          this.showAssignDeviceDialog = false;

          // Get fresh gate data to update the UI
          if (this.selectedGate) {
            // const gateID = this.selectedGate.gateID;
            this.gateService.getGateById(gateId).subscribe({
              next: (gateResponse) => {
                if (gateResponse.success) {
                  this.selectedGate = gateResponse.data;

                  // Update the gate in the table
                  const updatedGates = this.gates.map(gate => {
                    if (gate.gateID === gateId) {
                      return gateResponse.data;
                    }
                    return gate;
                  });

                  this.gates = updatedGates;
                  this.filteredGates = updatedGates;

                  // Also perform a full data reload to ensure dates are updated in the table
                  this.loadData();
                }
              },
              error: (error) => {
                console.error('Lỗi khi tải lại thông tin cửa:', error);
              }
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
      }
    });
  }

  unassignDeviceFromGate(deviceId: string, gateId: string, quantity: number): void {
    this.isLoading = true;

    const request = {
      deviceId: deviceId,
      gateId: gateId,
      quantity: quantity
    };

    // Store device name for display in toast message
    const deviceName = this.selectedDeviceForUnassign?.deviceName || 'thiết bị';

    this.deviceService.unassignDeviceFromGate(request).subscribe({
      next: (response) => {
        if (response.success) {
          toast.success(`Gỡ bỏ ${deviceName} khỏi cửa thành công`);

          // Reload devices first to update available quantities
          this.loadDevices();

          // Then reload the gate data to update the UI
          if (this.selectedGate && this.selectedGate.gateID === gateId) {
            this.gateService.getGateById(gateId).subscribe({
              next: (gateResponse) => {
                if (gateResponse.success) {
                  this.selectedGate = gateResponse.data;

                  // Make sure the gates list is also updated
                  const index = this.gates.findIndex(g => g.gateID === gateId);
                  if (index !== -1) {
                    this.gates[index] = gateResponse.data;
                    this.filteredGates = [...this.gates];
                  }
                }
              }
            });
          }

          // Also do a full data refresh to ensure everything is up to date
          this.loadData();

          // Close dialogs and reset selection
          this.showConfirmUnassignDeviceDialog = false;
          this.selectedDeviceForUnassign = null;
        } else {
          toast.error(response.message || 'Đã có lỗi xảy ra khi gỡ bỏ thiết bị khỏi cửa');
        }
        this.isLoading = false;
      },
      error: (error) => {
        console.error('Lỗi khi gỡ bỏ thiết bị khỏi cửa:', error);
        this.handleErrorMessages(error);
        this.isLoading = false;
        this.showConfirmUnassignDeviceDialog = false;
      }
    });
  }

  openUnassignGateDialog(room: any): void {
    if (!this.selectedGate) return;

    this.selectedRoomForUnassign = room;

    this.unassignGateForm.reset();
    this.unassignGateForm.patchValue({
      quantity: room.assignedQuantity
    });

    this.showUnassignGateDialog = true;
  }

  openUnassignDeviceDialog(device: any): void {
    if (!this.selectedGate) return;

    this.selectedDeviceForUnassign = {
      deviceId: device.deviceId,
      deviceName: device.deviceName || device.gateName || 'Unknown Device',
      model: device.model || 'Unknown Model',
      assignedQuantity: device.assignedQuantity
    };

    this.unassignDeviceForm.reset();
    this.unassignDeviceForm.patchValue({
      quantity: device.assignedQuantity
    });

    this.showUnassignDeviceDialog = true;
  }

  confirmUnassignGate(): void {
    this.showUnassignGateDialog = false;
    this.showConfirmUnassignGateDialog = true;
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
    const quantity = deviceFormGroup.get('quantity')?.value;

    if (!deviceId || !quantity) {
      return false; // If either deviceId or quantity is not set, no validation error
    }

    const selectedDevice = this.devices.find(d => d.id === deviceId);
    const availableQuantity = selectedDevice?.availableQuantity || 0;

    return quantity > availableQuantity;
  }

  hasQuantityExceedsError(): boolean {
    return this.devicesFormArray.controls.some(control => control.errors?.['quantityExceedsAvailable']);
  }

  hasRoomQuantityExceedsError(): boolean {
    return this.roomsFormArray.controls.some(control => control.errors?.['quantityExceedsAvailable']);
  }

  roomDuplicateValidator(): ValidatorFn {
    return (control: AbstractControl): ValidationErrors | null => {
      const rooms = control.value as { roomId: string; quantity: number }[];
      const roomIds = rooms.map(room => room.roomId);
      const hasDuplicates = roomIds.some((roomId, index) => roomId && roomIds.indexOf(roomId) !== index);
      return hasDuplicates ? { duplicateRooms: true } : null;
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

  isGateInstalled(gate: Gate): boolean {
    return gate.totalAssigned > 0;
  }
}