import { Component, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { toast } from 'ngx-sonner';
import { debounceTime, distinctUntilChanged } from 'rxjs';
import { Gate, GateStatus } from 'src/app/core/models/gate.model';
import { GateService } from 'src/app/core/services/gate.service';
import { RoomResponse } from 'src/app/core/models/room.model';
import { RoomService } from 'src/app/core/services/room.service';

@Component({
  selector: 'app-gate',
  templateUrl: './gate.component.html',
  styleUrl: './gate.component.scss'
})
export class GateComponent implements OnInit {
  gates: Gate[] = [];
  filteredGates: Gate[] = [];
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

  constructor(
    private gateService: GateService,
    private roomService: RoomService,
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
      price: ['', [Validators.required, Validators.min(1)]],
      totalQuantity: ['', [Validators.required, Validators.min(1)]]
    });

    this.assignForm = this.fb.group({
      roomId: ['', Validators.required],
      quantity: ['', [Validators.required, Validators.min(1)]],
      permissionLevel: ['BASIC', Validators.required],
      direction: ['IN', Validators.required],
      installDate: [new Date().toISOString().split('T')[0], Validators.required]
    });
  }

  ngOnInit(): void {
    this.setupSearch();
    this.loadData();
    this.loadRooms();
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

    const orderBy = this.sortColumn || '';

    this.gateService.getPagedGates(
      this.currentPage,
      this.pageSize,
      searchTerm,
      orderBy,
      this.sortDirection
    ).subscribe({
      next: (response) => {
        if (response.success) {
          let filteredData = response.data || [];

          if (this.filterConfig.gateName) {
            filteredData = filteredData.filter(gate =>
              gate.gateName.toLowerCase().includes(this.filterConfig.gateName.toLowerCase())
            );
          }

          if (this.filterConfig.gateStatus) {
            filteredData = filteredData.filter(gate =>
              gate.gateStatus.toLowerCase() === this.filterConfig.gateStatus.toLowerCase()
            );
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

  // Filter methods
  toggleFilters(): void {
    this.showFilters = !this.showFilters;
  }

  applyFilters(): void {
    this.currentPage = 1;
    this.loadData();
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

    console.log(`Sorting by: ${this.sortColumn}, Direction: ${this.sortDirection}`);

    this.loadData();
  }

  getSortIcon(column: string): string {
    if (this.sortColumn !== column) {
      return 'sort';
    }
    return this.sortDirection === 'asc' ? 'sort-up' : 'sort-down';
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

  editGate(gate: Gate): void {
    this.selectedGate = gate;

    this.gateForm.reset();
    this.gateForm.patchValue({
      gateName: gate.gateName,
      gateStatus: gate.gateStatus,
      model: gate.model,
      price: gate.price,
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
      permissionLevel: 'BASIC',
      direction: 'IN',
      installDate: today.toISOString().split('T')[0]
    });

    this.showAssignDialog = true;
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
        price: this.gateForm.value.price,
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
        price: this.gateForm.value.price,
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
        permissionLevel: assignData.permissionLevel,
        direction: assignData.direction,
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
              price: gateData.price,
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