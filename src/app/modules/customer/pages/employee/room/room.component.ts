import { Component, OnInit } from '@angular/core';
import { FormBuilder, FormControl, FormGroup, Validators } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { RoomService } from 'src/app/core/services/room.service';
import { PermissionLevel, RoomRequest, RoomResponse, RoomType } from 'src/app/core/models/room.model';
import { toast } from 'ngx-sonner';
import { debounceTime, distinctUntilChanged } from 'rxjs';
import { Guid } from 'guid-typescript';
import { animate, state, style, transition, trigger } from '@angular/animations';

@Component({
  selector: 'app-room',
  templateUrl: './room.component.html',
  animations: [
    trigger('expandCollapse', [
      state(
        'void',
        style({
          height: '0',
          opacity: 0,
          overflow: 'hidden',
        }),
      ),
      transition('void <=> *', [animate('300ms ease-out')]),
    ]),
    trigger('modalAnimation', [
      transition(':enter', [
        style({ opacity: 0, transform: 'translateY(-20px)' }),
        animate('300ms ease-out', style({ opacity: 1, transform: 'translateY(0)' })),
      ]),
      transition(':leave', [animate('200ms ease-in', style({ opacity: 0, transform: 'translateY(-20px)' }))]),
    ]),
    trigger('rowAnimation', [
      transition(':enter', [
        style({ opacity: 0, transform: 'translateX(-10px)' }),
        animate('200ms ease-out', style({ opacity: 1, transform: 'translateX(0)' })),
      ]),
    ]),
  ],
})
export class RoomComponent implements OnInit {
  // Lists and core data
  rooms: RoomResponse[] = [];
  roomTypes = Object.values(RoomType);
  roomTypeLabels: Record<RoomType, string> = {
    [RoomType.OFFICE]: 'Phòng làm việc',
    [RoomType.MEETING]: 'Phòng họp',
  };

  // State management
  isLoading: boolean = false;
  companyId: string = '';
  searchForm!: FormGroup;
  roomForm!: FormGroup;
  loading = false;
  roomId: Guid | null = null;
  showCreateModal = false;
  showEditModal = false;
  showDetailsModal = false;
  showAssignmentsModal = false;
  showDeleteModal = false;
  searchTermControl: FormControl = new FormControl('');
  isTableLoading: boolean = false;

  // Dialog control flags
  showCreateDialog = false;
  showUpdateDialog = false;
  showDeleteDialog = false;
  showDetailsDialog = false;
  selectedRoom: RoomResponse | null = null;
  roomToDelete: string | null = null;

  // Pagination
  currentPage = 1;
  pageSize = 10;
  totalItems = 0;
  pageSizeOptions = [5, 10, 25];
  searchTerm: string = '';

  // Sorting
  sortColumn: string = '';
  sortDirection: 'asc' | 'desc' = 'asc';
  showFilters: boolean = false;
  filterConfig: any = {
    roomNumber: '',
    roomType: '',
    permissionLevel: '',
  };

  permissionLevels = Object.values(PermissionLevel);
  permissionLevelLabels: Record<PermissionLevel, string> = {
    [PermissionLevel.LOW]: 'Mức thấp (Tất cả nhân viên)',
    [PermissionLevel.MEDIUM]: 'Mức trung (Quản lý trở lên)',
    [PermissionLevel.HIGH]: 'Mức cao (Giám đốc)',
  };

  constructor(
    private roomService: RoomService,
    private route: ActivatedRoute,
    private fb: FormBuilder,
    private router: Router,
  ) {
    this.route.params.subscribe((params) => {
      this.roomId = params['roomId'];
    });

    this.initializeForms();
  }

  private initializeForms(): void {
    this.searchForm = this.fb.group({
      searchTerm: [''],
    });

    this.roomForm = this.fb.group({
      companyID: ['', [Validators.required]],
      roomNumber: ['', [Validators.required]],
      description: [''], // Không bắt buộc
      roomType: [RoomType.OFFICE, [Validators.required]],
      floor: ['', [Validators.required]],
      permissionLevel: [PermissionLevel.LOW, [Validators.required]],
    });
  }

  ngOnInit(): void {
    this.setupSearch();
    this.searchTermControl = this.searchForm.get('searchTerm') as FormControl;

    this.route.queryParams.subscribe((params) => {
      if (params['companyId']) {
        this.companyId = params['companyId'];
        this.roomForm.patchValue({ companyID: Guid.parse(this.companyId) });
        this.loadData();
      }
    });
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

  loadData(): void {
    if (!this.companyId) return;

    this.isLoading = true;
    const searchTerm = this.searchTerm;

    this.roomService
      .getRooms({
        pageNumber: this.currentPage,
        pageSize: this.pageSize,
        searchTerm: searchTerm,
        sortBy: this.sortColumn,
        sortDirection: this.sortDirection,
        companyId: Guid.parse(this.companyId),
      })
      .subscribe({
        next: (response) => {
          if (response.success) {
            let filteredData = response.data;

            // Áp dụng bộ lọc theo số phòng nếu có
            if (this.filterConfig.roomNumber) {
              filteredData = filteredData.filter((room) =>
                room.roomNumber.toLowerCase().includes(this.filterConfig.roomNumber.toLowerCase()),
              );
            }
            // Áp dụng bộ lọc theo loại phòng nếu có
            if (this.filterConfig.roomType) {
              filteredData = filteredData.filter((room) => room.roomType === this.filterConfig.roomType);
            }

            if (this.filterConfig.permissionLevel) {
              filteredData = filteredData.filter((room) => room.permissionLevel === this.filterConfig.permissionLevel);
            }

            this.rooms = filteredData;
            this.totalItems = response.totalCount;
          } else {
            toast.error(response.message || 'Đã có lỗi xảy ra khi tải danh sách phòng');
          }
          this.isLoading = false;
        },
        error: () => {
          toast.error('Đã có lỗi xảy ra khi tải danh sách phòng');
          this.isLoading = false;
        },
      });
  }

  onSearch(event: any): void {
    this.searchTerm = event.target.value;
    this.currentPage = 1;
    this.loadData();
  }

  refreshTable(): void {
    if (!this.companyId) return;

    // Only set table loading state, not the entire page
    this.isTableLoading = true;

    // Get the current filters and search terms
    const searchTerm = this.searchTerm;

    this.roomService
      .getRooms({
        pageNumber: this.currentPage,
        pageSize: this.pageSize,
        searchTerm: searchTerm,
        sortBy: this.sortColumn,
        sortDirection: this.sortDirection,
        companyId: Guid.parse(this.companyId),
      })
      .subscribe({
        next: (response) => {
          if (response.success) {
            let filteredData = response.data;

            // Apply filters
            if (this.filterConfig.roomNumber) {
              filteredData = filteredData.filter((room) =>
                room.roomNumber.toLowerCase().includes(this.filterConfig.roomNumber.toLowerCase()),
              );
            }
            if (this.filterConfig.roomType) {
              filteredData = filteredData.filter((room) => room.roomType === this.filterConfig.roomType);
            }

            if (this.filterConfig.permissionLevel) {
              filteredData = filteredData.filter((room) => room.permissionLevel === this.filterConfig.permissionLevel);
            }

            this.rooms = filteredData;
            this.totalItems = response.totalCount;
          } else {
            toast.error(response.message || 'Đã có lỗi xảy ra khi tải danh sách phòng');
          }
          // Only clear the table loading state
          this.isTableLoading = false;
        },
        error: () => {
          toast.error('Đã có lỗi xảy ra khi tải danh sách phòng');
          this.isTableLoading = false;
        },
      });
  }

  // Pagination handlers
  onPageChange(event: any): void {
    const page = typeof event === 'object' ? parseInt(event.target.value, 10) : event;
    this.currentPage = page;
    this.loadData();
  }

  getTotalPages(): number {
    return Math.ceil(this.totalItems / this.pageSize);
  }

  onPageSizeChange(event: any): void {
    const pageSize = typeof event === 'object' ? parseInt(event.target.value, 10) : event;
    this.pageSize = pageSize;
    this.currentPage = 1;
    this.loadData();
  }

  closeModals(): void {
    this.showCreateModal = false;
    this.showEditModal = false;
    this.showDetailsModal = false;
    this.showDeleteModal = false;
    this.selectedRoom = null;
    this.roomToDelete = null;
    this.roomForm.reset({
      companyID: Guid.parse(this.companyId),
      roomType: RoomType.OFFICE,
    });
  }

  // Sorting handlers
  onSort(column: string): void {
    if (this.sortColumn === column) {
      this.sortDirection = this.sortDirection === 'asc' ? 'desc' : 'asc';
    } else {
      this.sortColumn = column;
      this.sortDirection = 'desc';
    }
    this.loadData();
  }

  getSortIcon(column: string): string {
    if (this.sortColumn !== column) return 'sort';
    return this.sortDirection === 'asc' ? 'sort-up' : 'sort-down';
  }

  getRoomTypeLabel(type: RoomType): string {
    return this.roomTypeLabels[type] || type;
  }

  // Dialog handlers
  openCreateDialog(): void {
    this.roomForm.reset({
      companyID: Guid.parse(this.companyId),
      roomNumber: '',
      description: '',
      roomType: RoomType.OFFICE,
      floor: '',
      permissionLevel: PermissionLevel.LOW,
    });
    this.showCreateDialog = true;
  }

  openUpdateDialog(room: RoomResponse): void {
    this.selectedRoom = room;
    this.roomForm.patchValue({
      companyID: room.companyID,
      roomNumber: room.roomNumber,
      description: room.description,
      roomType: room.roomType,
      floor: room.floor,
      permissionLevel: room.permissionLevel || PermissionLevel.LOW,
    });
    this.showUpdateDialog = true;
  }

  openDetailsDialog(room: RoomResponse): void {
    this.selectedRoom = room;
    this.showDetailsDialog = true;
  }

  openDeleteDialog(room: RoomResponse): void {
    this.selectedRoom = room;
    this.showDeleteDialog = true;
  }

  closeDialogs(): void {
    this.showCreateDialog = false;
    this.showUpdateDialog = false;
    this.showDeleteDialog = false;
    this.showDetailsDialog = false;
    this.selectedRoom = null;
    this.roomForm.reset({
      companyID: Guid.parse(this.companyId),
      roomType: RoomType.OFFICE,
    });
  }

  onSubmitCreate(): void {
    if (this.roomForm.invalid) return;

    this.loading = true;
    const formValue = this.roomForm.value;
    const roomRequest: RoomRequest = {
      companyID: typeof formValue.companyID === 'object' ? formValue.companyID.toString() : formValue.companyID,
      roomNumber: formValue.roomNumber,
      description: formValue.description || '',
      roomType: formValue.roomType,
      floor: formValue.floor,
      permissionLevel: formValue.permissionLevel,
    };

    this.roomService.createRoom(roomRequest).subscribe({
      next: (response) => {
        if (response.success) {
          toast.success('Thêm phòng thành công');
          this.closeDialogs();

          this.sortColumn = '';
          this.sortDirection = 'desc';
          this.currentPage = 1;
          this.loadData();
        } else {
          toast.error(response.message || 'Đã có lỗi xảy ra khi thêm phòng');
          this.loading = false;
        }
      },
      error: (error) => {
        this.loading = false;
        if (typeof error === 'object' && error.message) {
          toast.error(error.message);
        } else if (error.error && error.error.message) {
          toast.error(error.error.message);
        } else {
          toast.error('Đã xảy ra lỗi khi thêm phòng');
        }
      },
      complete: () => {
        this.loading = false;
      },
    });
  }

  onSubmitUpdate(): void {
    if (this.roomForm.invalid || !this.selectedRoom) return;

    this.loading = true;
    const roomRequest: RoomRequest = this.roomForm.value;

    this.roomService.updateRoom(this.selectedRoom.id, roomRequest).subscribe({
      next: (response) => {
        if (response.success) {
          toast.success('Cập nhật phòng thành công');
          this.closeDialogs();
          this.loadData();
        } else {
          toast.error(response.message || 'Đã có lỗi xảy ra khi cập nhật phòng');
          this.loading = false;
        }
      },
      error: (error) => {
        this.loading = false;
        if (typeof error === 'object' && error.message) {
          toast.error(error.message);
        } else if (error.error && error.error.message) {
          toast.error(error.error.message);
        } else {
          toast.error('Đã xảy ra lỗi khi cập nhật phòng');
        }
      },
      complete: () => {
        this.loading = false;
      },
    });
  }

  handleDelete(): void {
    if (this.selectedRoom) {
      this.loading = true;
      this.roomService.deleteRoom(this.selectedRoom.id).subscribe({
        next: (response) => {
          if (response.success) {
            toast.success('Xóa phòng thành công');
            this.closeDialogs();
            this.loadData();
          } else {
            toast.error(response.message || 'Đã có lỗi xảy ra khi xóa phòng');
            this.loading = false;
          }
        },
        error: (error) => {
          this.loading = false;
          if (typeof error === 'object' && error.message) {
            toast.error(error.message);
          } else if (error.error && error.error.message) {
            toast.error(error.error.message);
          } else {
            toast.error('Đã xảy ra lỗi khi xóa phòng');
          }
        },
        complete: () => {
          this.loading = false;
        },
      });
    }
  }

  navigateToGate(room: RoomResponse): void {
    this.router.navigate(['/my-organization/gate'], { queryParams: { roomId: room.id } });
  }

  toggleFilters(): void {
    this.showFilters = !this.showFilters;
  }

  applyFilters(): void {
    this.currentPage = 1;
    this.loadData();
  }

  resetFilters(): void {
    this.filterConfig = {
      roomNumber: '',
      roomType: '',
      permissionLevel: '',
    };
    this.loadData();
  }

  getPages(totalPages: number): number[] {
    return Array.from({ length: totalPages }, (_, i) => i + 1);
  }

  goBackToCompanyList(): void {
    this.router.navigate(['/my-organization/companies']);
  }
}
