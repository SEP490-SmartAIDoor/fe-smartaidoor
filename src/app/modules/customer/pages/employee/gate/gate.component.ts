import { Component, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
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

  // Dialog states
  showCreateDialog = false;
  showUpdateDialog = false;
  showDeleteDialog = false;
  showAssignDialog = false;
  showAssignDeviceDialog = false;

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
      roomId: ['', Validators.required],
      quantity: ['', [Validators.required, Validators.min(1)]],
      installDate: [new Date().toISOString().split('T')[0], Validators.required]
    });

    this.assignDeviceForm = this.fb.group({
      deviceId: ['', Validators.required],
      gateId: ['', Validators.required],
      quantity: [1, [Validators.required, Validators.min(1)]],
      startDate: [new Date().toISOString().split('T')[0], Validators.required],
      endDate: ['', Validators.required]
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
      case 'createddate':
        return gate.createdDate;
      case 'installdate':
        // If you want to sort by the latest installation date
        return gate.gateAssignments && gate.gateAssignments.length > 0
          ? new Date(Math.max(...gate.gateAssignments.map(a => new Date(a.installDate).getTime())))
          : null;
      default:
        return '';
    }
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

  selectedRoomDetails: {
    companyName?: string;
    organizationName?: string;
  } | null = null;

  onRoomSelect(event: any): void {
    const selectedRoomId = event.target.value;

    if (selectedRoomId) {
      // Find the selected room's details
      const selectedRoom = this.rooms.find(room => room.id === selectedRoomId);

      if (selectedRoom) {
        this.selectedRoomDetails = {
          companyName: selectedRoom.companyName,
          organizationName: selectedRoom.organizationName
        };
      } else {
        this.selectedRoomDetails = null;
      }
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

    if (this.selectedGate.gateStatus !== 'ACTIVE') {
      toast.error('Chỉ cửa ở trạng thái hoạt động mới có thể được phân bổ');
      return;
    }

    this.assignForm.reset();

    this.loadRooms();

    const today = new Date();
    this.assignForm.patchValue({
      quantity: 1,
      installDate: today.toISOString().split('T')[0]
    });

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
    // Mặc định endDate là 3 tháng sau startDate
    const endDate = new Date();
    endDate.setMonth(endDate.getMonth() + 3);

    this.assignDeviceForm.patchValue({
      gateId: gate.gateID,
      quantity: 1,
      startDate: today.toISOString().split('T')[0],
      endDate: endDate.toISOString().split('T')[0]
    });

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
      const assignData = this.assignForm.value;

      const availableQuantity = this.selectedGate.totalQuantity - this.selectedGate.totalAssigned;
      if (assignData.quantity > availableQuantity) {
        toast.error(`Số lượng yêu cầu (${assignData.quantity}) vượt quá số lượng khả dụng (${availableQuantity})`);
        return;
      }

      const assignRequest = [{
        roomID: assignData.roomId,
        quantity: assignData.quantity,
        installDate: assignData.installDate
      }];

      this.assignGatesToRoom(this.selectedGate.gateID, assignRequest);
    } else {
      Object.keys(this.assignForm.controls).forEach(key => {
        const control = this.assignForm.get(key);
        control?.markAsTouched();
      });
    }
  }

  onSubmitAssignDevice(): void {
    if (this.assignDeviceForm.valid && this.selectedGate) {
      const formData = this.assignDeviceForm.value;

      // Lấy thông tin device được chọn
      const selectedDevice = this.devices.find(d => d.id === formData.deviceId);
      if (!selectedDevice) {
        toast.error('Thiết bị không tìm thấy');
        return;
      }

      // Kiểm tra số lượng khả dụng
      if (formData.quantity > selectedDevice.availableQuantity) {
        toast.error(`Số lượng yêu cầu (${formData.quantity}) vượt quá số lượng khả dụng (${selectedDevice.availableQuantity})`);
        return;
      }

      const assignBatchRequest = [{
        gateID: formData.gateId,
        quantity: formData.quantity,
        startDate: formData.startDate,
        endDate: formData.endDate
      }];

      this.assignDeviceToGate(formData.deviceId, assignBatchRequest);
    } else {
      Object.keys(this.assignDeviceForm.controls).forEach(key => {
        const control = this.assignDeviceForm.get(key);
        control?.markAsTouched();
      });
    }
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
        } else {
          toast.error(response.message || 'Đã có lỗi xảy ra khi gỡ bỏ cửa khỏi phòng');
        }
        this.isLoading = false;
      },
      error: (error) => {
        console.error('Lỗi khi gỡ bỏ cửa khỏi phòng:', error);
        this.handleErrorMessages(error);
        this.isLoading = false;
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

  assignDeviceToGate(deviceId: string, assignBatchRequest: AssignDeviceBatchRequest[]): void {
    this.isLoading = true;
    this.deviceService.assignDeviceBatchToGate(deviceId, assignBatchRequest).subscribe({
      next: (response) => {
        if (response.success) {
          toast.success('Phân công thiết bị cho cửa thành công');
          this.loadDevices(); // Cập nhật lại danh sách thiết bị
          this.showAssignDeviceDialog = false;

          // Cập nhật lại thông tin cửa sau khi gán thiết bị
          if (this.selectedGate) {
            this.gateService.getGateById(this.selectedGate.gateID).subscribe({
              next: (gateResponse) => {
                if (gateResponse.success) {
                  this.selectedGate = gateResponse.data;
                }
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

    console.log('UnassignDeviceFromGate request:', request);

    this.deviceService.unassignDeviceFromGate(request).subscribe({
      next: (response) => {
        if (response.success) {
          toast.success('Gỡ bỏ thiết bị khỏi cửa thành công');
          this.loadDevices(); // Cập nhật lại danh sách thiết bị

          // Cập nhật lại thông tin cửa sau khi gỡ thiết bị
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
          toast.error(response.message || 'Đã có lỗi xảy ra khi gỡ bỏ thiết bị khỏi cửa');
        }
        this.isLoading = false;
      },
      error: (error) => {
        console.error('Lỗi khi gỡ bỏ thiết bị khỏi cửa:', error);
        this.handleErrorMessages(error);
        this.isLoading = false;
      }
    });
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

  getLatestInstallDate(gate: Gate): Date | null {
    if (!gate.gateAssignments || gate.gateAssignments.length === 0) {
      return null;
    }

    return gate.gateAssignments.reduce((latest, current) => {
      const currentDate = new Date(current.installDate);
      return latest > currentDate ? latest : currentDate;
    }, new Date(0));
  }
}