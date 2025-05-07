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

interface AccessLog {
  timestamp: Date;
  gateName: string;
  accessType: string;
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

  constructor(private route: ActivatedRoute, private employeeService: EmployeeService, private location: Location) {}

  ngOnInit(): void {
    this.route.queryParamMap.subscribe((params) => {
      const employeeId = params.get('employeeId');
      if (employeeId) {
        this.loadEmployeeDetail(employeeId);
      } else {
        toast.error('Employee ID không hợp lệ.');
      }
    });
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

  private groupLogs(): void {
    if (!this.employee) {
      this.groupedLogs = [];
      return;
    }

    const raw: AccessLog[] = this.employee.accessLogs
      .map(l => ({ timestamp: new Date(l.timestamp), gateName: l.gateName ?? 'Unknown Gate', accessType: l.accessType }))
      .sort((a, b) => b.timestamp.getTime() - a.timestamp.getTime());

    const map = new Map<string, LogGroup>();
    raw.forEach(log => {
      const key = log.timestamp.toDateString();
      if (!map.has(key)) {
        map.set(key, { date: new Date(log.timestamp.getFullYear(), log.timestamp.getMonth(), log.timestamp.getDate()), logs: [], isRecent: false });
      }
      map.get(key)!.logs.push(log);
    });

    const threeDaysAgo = new Date();
    threeDaysAgo.setDate(threeDaysAgo.getDate() - 3);

    this.groupedLogs = Array.from(map.values())
      .map(g => ({ ...g, isRecent: g.date >= new Date(threeDaysAgo.getFullYear(), threeDaysAgo.getMonth(), threeDaysAgo.getDate()) }))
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
