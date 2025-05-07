import { Component, OnInit } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { finalize } from 'rxjs/operators';
import { toast } from 'ngx-sonner';
import { EmployeeService } from 'src/app/core/services/employee.service';
import {
  EmployeeDetailResponse,
  EmployeePosition,
  EmployeeStatus,
} from 'src/app/modules/uikit/pages/table/model/responses/employee-detail-response';
import { Location } from '@angular/common';
type RangeType = 'TUAN' | 'THANG';

interface AccessLog {
  timestamp: Date;
  gateName: string;
  accessType: string;
  roomName?: string;
}

interface LogGroup {
  date: Date;
  logs: AccessLog[];
  isRecent: boolean;
}

@Component({
  selector: 'app-employee-detail',
  templateUrl: './employee-detail.component.html',
  styleUrls: ['./employee-detail.component.scss'],
})
export class EmployeeDetailComponent implements OnInit {
  employee: EmployeeDetailResponse | null = null;
  loading: boolean = false;
  selectedTab: 'faces' | 'schedules' | 'logs' = 'faces';
  employeeStatusDisplay: string = '';
  employeePositionDisplay: string = '';
  groupedLogs: LogGroup[] = [];
  weekStart!: Date;
  weekEnd!: Date;
  currentRange: RangeType = 'TUAN';

  constructor(private route: ActivatedRoute, private employeeService: EmployeeService, private location: Location) { }

  ngOnInit(): void {
    this.initCurrentWeek();
    this.route.queryParamMap.subscribe((params) => {
      const employeeId = params.get('employeeId');
      if (employeeId) {
        this.loadEmployeeDetail(employeeId);
      } else {
        toast.error('Employee ID không hợp lệ.');
      }
    });
  }

  private afterLoadLogs(): void {
    this.groupLogs();
  }

  onSchedulesChanged(): void {
    if (this.employee?.id) {
      this.loadEmployeeDetail(this.employee.id);
    }
  }

  loadEmployeeDetail(employeeId: string): void {
    this.loading = true;
    this.employeeService
      .getEmployeeById(employeeId)
      .pipe(
        finalize(() => {
          this.loading = false;
        }),
      )
      .subscribe({
        next: (response) => {
          if (response.success) {
            this.employee = response.data;
            this.employee.employeeFaces?.forEach((face) => {
              face._show = false;
            });
            if (this.employee) {
              this.employeeStatusDisplay = this.getEmployeeStatusDisplay(this.employee.status);
              this.employeePositionDisplay = this.getEmployeePositionDisplay(this.employee.position);
              this.groupLogs();
            }
            console.log('Employee schedules:', this.employee.employeeSchedules);
          } else {
            toast.error(response.message);
          }
        },
        error: (err) => {
          console.error('Error fetching employee detail:', err);
          toast.error(err.message);
        },
      });
  }

  private initCurrentWeek(): void {
    const now = new Date();
    // Giả sử tuần bắt đầu từ thứ Hai (getDay(): 1)
    const day = now.getDay();
    const diffToMonday = (day + 6) % 7;             // 0->Mon,6->Sun
    this.weekStart = new Date(now.getFullYear(), now.getMonth(), now.getDate() - diffToMonday);
    this.weekEnd = new Date(this.weekStart);
    this.weekEnd.setDate(this.weekStart.getDate() + 6);
  }

  changeWeek(offsetWeeks: number): void {
    // cộng/trừ offsetWeeks * 7 ngày
    this.weekStart.setDate(this.weekStart.getDate() + offsetWeeks * 7);
    this.weekEnd.setDate(this.weekStart.getDate() + 6);
    this.groupLogs();
  }

  changeRange(range: RangeType): void {
    if (this.currentRange === range) return;
    this.currentRange = range;
    this.groupLogs();
  }

  private groupLogs(): void {
    if (!this.employee) { this.groupedLogs = []; return; }

    // 1. Tính start/end tùy TUAN hoặc THANG
    const now = new Date();
    let startDate: Date, endDate: Date;
    if (this.currentRange === 'TUAN') {
      // tuần hiện tại: từ thứ Hai → Chủ nhật
      const day = now.getDay();
      const diffToMonday = (day + 6) % 7;
      startDate = new Date(now.getFullYear(), now.getMonth(), now.getDate() - diffToMonday);
      endDate = new Date(startDate);
      endDate.setDate(startDate.getDate() + 6);
    } else {
      // tháng hiện tại: từ ngày 1 → cuối tháng
      startDate = new Date(now.getFullYear(), now.getMonth(), 1);
      endDate = new Date(now.getFullYear(), now.getMonth() + 1, 0); // 0 = last day của tháng
    }
    // đẩy endDate lên 23:59:59
    endDate.setHours(23, 59, 59, 999);

    // 2. Lọc và map lại AccessLog
    const raw = this.employee.accessLogs
      .map(l => ({
        timestamp: new Date(l.timestamp),
        gateName: l.gateName!,
        accessType: l.accessType,
        roomName: l.roomName!,
      }))
      .filter(l => l.timestamp >= startDate && l.timestamp <= endDate)
      .sort((a, b) => b.timestamp.getTime() - a.timestamp.getTime());

    // 3. Nhóm theo ngày
    const map = new Map<string, LogGroup>();
    raw.forEach(log => {
      const key = log.timestamp.toDateString();
      if (!map.has(key)) {
        map.set(key, {
          date: new Date(log.timestamp.getFullYear(), log.timestamp.getMonth(), log.timestamp.getDate()),
          logs: [],
          isRecent: true
        });
      }
      map.get(key)!.logs.push(log);
    });

    this.groupedLogs = Array.from(map.values())
      .sort((a, b) => b.date.getTime() - a.date.getTime());
  }

  getEmployeeStatusDisplay(status: EmployeeStatus): string {
    switch (status) {
      case EmployeeStatus.ACTIVE:
        return 'Đang làm việc';
      case EmployeeStatus.INACTIVE:
        return 'Đã nghỉ việc';
      case EmployeeStatus.SUSPENDED:
        return 'Tạm đình chỉ';
      default:
        return status;
    }
  }

  getEmployeePositionDisplay(position: EmployeePosition): string {
    switch (position) {
      case EmployeePosition.MANAGER:
        return 'Quản lý';
      case EmployeePosition.OFFICER:
        return 'Nhân viên';
      case EmployeePosition.DIRECTOR:
        return 'Giám đốc';
      default:
        return position;
    }
  }

  goBack(): void {
    this.location.back();
  }
}
