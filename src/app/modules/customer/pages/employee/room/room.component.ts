import { Component, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { RoomService } from 'src/app/core/services/room.service';
import { RoomResponse, RoomType } from 'src/app/core/models/room.model';
import { toast } from 'ngx-sonner';
import { debounceTime, distinctUntilChanged } from 'rxjs';
import { Guid } from 'guid-typescript';

@Component({
  selector: 'app-room',
  templateUrl: './room.component.html'
})
export class RoomComponent implements OnInit {
  // Lists and core data
  rooms: RoomResponse[] = [];
  roomTypes = Object.values(RoomType);
  roomTypeLabels: Record<RoomType, string> = {
    [RoomType.OFFICE]: 'Phòng làm việc',
    [RoomType.MEETING]: 'Phòng họp'
  };

  // State management
  isLoading: boolean = false;
  companyId: string = '';
  searchForm!: FormGroup;
  roomForm!: FormGroup;
  roomId: Guid | null = null;

  // Dialog control flags
  showCreateDialog = false;
  showUpdateDialog = false;
  showDeleteDialog = false;
  showDetailsDialog = false;
  selectedRoom: RoomResponse | null = null;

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
    roomType: ''
  };

  constructor(
    private roomService: RoomService,
    private route: ActivatedRoute,
    private fb: FormBuilder,
    private router: Router
  ) {

    this.route.params.subscribe(params => {
      this.roomId = params['roomId'];
    });

    this.initializeForms();
  }

  private initializeForms(): void {
    this.searchForm = this.fb.group({
      searchTerm: ['']
    });

    this.roomForm = this.fb.group({
      roomNumber: ['', [Validators.required]],
      description: [''],
      roomType: [RoomType.OFFICE, [Validators.required]],
      capacity: [0, [Validators.required, Validators.min(1)]],
      floor: ['', [Validators.required]]
    });
  }

  ngOnInit(): void {
    this.setupSearch();

    this.route.queryParams.subscribe(params => {
      if (params['companyId']) {
        this.companyId = params['companyId'];
        this.loadData();
      }
    });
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
    if (!this.companyId) return;

    this.isLoading = true;
    const searchTerm = this.searchTerm;

    this.roomService.getRooms({
      pageNumber: this.currentPage,
      pageSize: this.pageSize,
      searchTerm: searchTerm,
      sortBy: this.sortColumn,
      sortDirection: this.sortDirection,
      companyId: Guid.parse(this.companyId)
    }).subscribe({
      next: (response) => {
        if (response.success) {
          let filteredData = response.data;

          // Áp dụng bộ lọc theo số phòng nếu có
          if (this.filterConfig.roomNumber) {
            filteredData = filteredData.filter(room =>
              room.roomNumber.toLowerCase().includes(this.filterConfig.roomNumber.toLowerCase())
            );
          }
          // Áp dụng bộ lọc theo loại phòng nếu có
          if (this.filterConfig.roomType) {
            filteredData = filteredData.filter(room =>
              room.roomType.toLowerCase() === this.filterConfig.roomType.toLowerCase()
            );
          }

          this.rooms = filteredData;
          // Nếu API đã trả về tổng số, bạn có thể giữ nguyên hoặc cập nhật lại theo filteredData.length
          this.totalItems = response.totalCount;
        } else {
          toast.error(response.message || 'Đã có lỗi xảy ra khi tải danh sách phòng');
        }
        this.isLoading = false;
      },
      error: () => {
        toast.error('Đã có lỗi xảy ra khi tải danh sách phòng');
        this.isLoading = false;
      }
    });
  }

  onSearch(event: any): void {
    this.searchTerm = event.target.value;
    this.currentPage = 1;
    this.loadData();
  }

  // Pagination handlers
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
      roomType: RoomType.OFFICE,
      capacity: 0
    });
    this.showCreateDialog = true;
  }

  openUpdateDialog(room: RoomResponse): void {
    this.selectedRoom = room;
    this.roomForm.patchValue({
      roomNumber: room.roomNumber,
      description: room.description,
      roomType: room.roomType,
      capacity: room.capacity,
      floor: room.floor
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
      roomType: RoomType.OFFICE,
      capacity: 0
    });
  }

  handleCreate(): void {
    if (this.roomForm.valid) {
      // TODO: Implement create API call
      toast.success('Tính năng đang được phát triển');
      this.closeDialogs();
    } else {
      this.roomForm.markAllAsTouched();
    }
  }

  handleUpdate(): void {
    if (this.roomForm.valid && this.selectedRoom) {
      // TODO: Implement update API call
      toast.success('Tính năng đang được phát triển');
      this.closeDialogs();
    } else {
      this.roomForm.markAllAsTouched();
    }
  }

  handleDelete(): void {
    if (this.selectedRoom) {
      // TODO: Implement delete API call
      toast.success('Tính năng đang được phát triển');
      this.closeDialogs();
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
      roomType: ''
    };
    this.loadData();
  }
}