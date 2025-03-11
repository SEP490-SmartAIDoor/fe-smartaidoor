import { Component, EventEmitter, Input, OnChanges, OnInit, Output, SimpleChanges, TemplateRef, ViewChild } from '@angular/core';
import { CalendarOptions, DateSelectArg, EventClickArg } from '@fullcalendar/core';
import dayGridPlugin from '@fullcalendar/daygrid';
import timeGridPlugin from '@fullcalendar/timegrid';
import interactionPlugin from '@fullcalendar/interaction';
import { Dialog } from '@angular/cdk/dialog';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { toast } from 'ngx-sonner';
import { finalize } from 'rxjs/operators';
import { CreateEmployeeScheduleRequest, EmployeeSchedule, ScheduleType, UpdateEmployeeScheduleRequest } from 'src/app/core/models/employee-schedule.model';
import { EmployeeScheduleService } from 'src/app/core/services/employee-schedule.service';
import { BaseResponse } from 'src/app/core/models/base-response.model';
import listPlugin from '@fullcalendar/list';

interface ScheduleFormValue {
  title: string;
  scheduleType: ScheduleType;
  startTime: string;
  endTime: string;
  dateRangeStart: string | null;
  dateRangeEnd: string | null;
  startDate: Date | null;
  endDate: Date | null;
}

@Component({
  selector: 'app-work-schedule-calendar',
  templateUrl: './work-schedule-calendar.component.html',
  styleUrls: ['./work-schedule-calendar.component.scss']
})
export class WorkScheduleCalendarComponent implements OnInit, OnChanges {
  @Input() employeeId!: string;
  @Input() schedules: EmployeeSchedule[] = [];
  @Output() schedulesChanged = new EventEmitter<void>();
  @ViewChild('scheduleModal') scheduleModal!: TemplateRef<any>;
  @ViewChild('confirmDeleteModal') confirmDeleteModal!: TemplateRef<any>;

  readonly OVERTIME_THRESHOLD = 8.0;
  scheduleForm!: FormGroup;
  loading = false;
  isEditMode = false;
  selectedSchedule: EmployeeSchedule | null = null;
  selectedDates: Date[] = [];
  ScheduleType = ScheduleType;
  showOvertimeWarning = false;
  hasWeekendDays = false;
  showDateRangeWarning = false;
  showDateRangePicker = false;
  calendarOptions: CalendarOptions = {
    plugins: [dayGridPlugin, timeGridPlugin, interactionPlugin, listPlugin],
    initialView: 'dayGridMonth',
    headerToolbar: {
      left: 'prev,next today createBatch',
      center: 'title',
      right: 'dayGridMonth,timeGridWeek,timeGridDay,listDay'
    },
    selectable: true,
    select: this.handleDateSelect.bind(this),
    events: [],
    selectMirror: true,
    dayMaxEvents: true,
    selectMinDistance: 5,
    unselectAuto: false,
    listDayFormat: { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' },
    listDaySideFormat: false, // Ẩn ngày ở cột bên
    noEventsContent: 'Không có sự kiện nào trong ngày',

    customButtons: {
      createBatch: {
        text: 'Tạo lịch làm việc',
        click: () => {
          this.isEditMode = false;
          this.selectedDates = [];
          this.showDateRangePicker = true;
          this.resetForm();
          this.openModal();
        }
      }
    },

    dayCellClassNames: (arg) => {
      const today = new Date();
      today.setHours(0, 0, 0, 0);

      if (arg.date.getDay() === 0 || arg.date.getDay() === 6) {
        return ['weekend-day'];
      }

      if (arg.date < today) {
        return ['past-day'];
      }

      return [];
    },

    eventClick: (clickInfo) => {
      const eventDate = new Date(clickInfo.event.start!);
      const today = new Date();
      today.setHours(0, 0, 0, 0);

      if (eventDate < today) {
        toast.error('Không thể chỉnh sửa lịch làm việc trong quá khứ');
        return;
      }

      this.handleEventClick(clickInfo);
    },

    views: {
      listDay: {
        type: 'listDay',
        titleFormat: { weekday: 'long', year: 'numeric', month: 'long', day: '2-digit' },
        displayEventTime: true,
        displayEventEnd: true,
        duration: { days: 7 }, // Show entire week
        dayHeaderFormat: { weekday: 'long', year: 'numeric', month: 'long', day: '2-digit' }
      }
    },

    selectConstraint: {
      start: new Date(),
    },

    eventTimeFormat: { // Định dạng thời gian trong list view
      hour: '2-digit',
      minute: '2-digit',
      meridiem: false,
      hour12: false
    },

    // Thêm options cho hiển thị
    eventDisplay: 'block',
    eventOverlap: false,

    editable: true,
    eventDurationEditable: true,
    eventResizableFromStart: true,

    locale: 'vi',
    firstDay: 1,
    buttonText: {
      today: 'Hôm nay',
      month: 'Tháng',
      week: 'Tuần',
      day: 'Ngày',
      list: 'Danh sách'
    },

    buttonIcons: {
      prev: 'chevron-left',
      next: 'chevron-right',
      prevYear: 'chevrons-left',
      nextYear: 'chevrons-right'
    },
  };

  constructor(
    private fb: FormBuilder,
    private dialog: Dialog,
    private scheduleService: EmployeeScheduleService
  ) {
    this.initForm();
  }

  private initForm(): void {
    this.scheduleForm = this.fb.group({
      title: ['', [Validators.required]],
      scheduleType: [ScheduleType.REGULAR],
      startTime: ['09:00', [Validators.required]],
      endTime: ['17:00', [Validators.required]],
      dateRangeStart: [null],
      dateRangeEnd: [null],
      startDate: [null],
      endDate: [null]
    });

    this.scheduleForm.get('dateRangeStart')?.valueChanges.subscribe(value => {
      if (value) {
        this.scheduleForm.patchValue({ startDate: new Date(value) }, { emitEvent: false });
      }
    });

    this.scheduleForm.get('dateRangeEnd')?.valueChanges.subscribe(value => {
      if (value) {
        this.scheduleForm.patchValue({ endDate: new Date(value) }, { emitEvent: false });
      }
    });

    // Subscribe to form changes
    this.scheduleForm.valueChanges.subscribe(() => {
      this.validateWorkingHours();

      // Add date range validation
      if (this.selectedDates.length === 0) {
        const start = this.scheduleForm.get('dateRangeStart')?.value;
        const end = this.scheduleForm.get('dateRangeEnd')?.value;
        if (start && end) {
          this.validateDateRange();
        }
      }
    });
  }

  ngOnInit(): void {
    this.loadEvents();
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['schedules']) {
      this.loadEvents();
    }
  }

  loadEvents(): void {
    if (!this.schedules || this.schedules.length === 0) {
      this.calendarOptions = {
        ...this.calendarOptions,
        events: []
      };
      return;
    }

    const events = this.schedules
      .filter(schedule => !schedule.isDeleted)
      .map(schedule => {
        // Create date from the timestamp and set to local timezone
        const timestamp = new Date(schedule.timestamp);
        const localDate = new Date(
          timestamp.getFullYear(),
          timestamp.getMonth(),
          timestamp.getDate()
        );

        const [startHours, startMinutes] = schedule.startTime.split(':').map(Number);
        const [endHours, endMinutes] = schedule.endTime.split(':').map(Number);

        const start = new Date(localDate);
        start.setHours(startHours, startMinutes, 0);

        const end = new Date(localDate);
        end.setHours(endHours, endMinutes, 0);

        return {
          id: schedule.scheduleID,
          title: this.formatEventTitle(schedule),
          start,
          end,
          extendedProps: { schedule },
          className: this.getEventClassName(schedule.scheduleType)
        };
      });

    this.calendarOptions = {
      ...this.calendarOptions,
      events
    };
  }

  private formatEventTitle(schedule: EmployeeSchedule): string {
    const hours = this.calculateWorkingHours(schedule.startTime, schedule.endTime);
    return `${schedule.title} (${hours}h)`;
  }

  private getEventClassName(scheduleType: ScheduleType): string {
    switch (scheduleType) {
      case ScheduleType.OVERTIME:
        return 'bg-orange-500';
      case ScheduleType.TEMPORARY:
        return 'bg-purple-500';
      default:
        return 'bg-blue-500';
    }
  }

  handleDateSelect(selectInfo: DateSelectArg): void {
    // Convert dates to local timezone
    const start = new Date(selectInfo.start);
    const end = new Date(selectInfo.end);
    end.setDate(end.getDate() - 1); // Trừ 1 ngày vì FullCalendar trả về ngày kết thúc là ngày tiếp theo

    const allSelectedDates = this.getDatesInRange(start, end);

    const selectedDates = allSelectedDates.filter(date =>
      date.getDay() !== 0 && date.getDay() !== 6
    );

    this.showDateRangePicker = false;

    if (selectedDates.length === 0) {
      toast.error('Không có ngày làm việc hợp lệ trong khoảng thời gian đã chọn (sau khi loại bỏ cuối tuần)');
      return;
    }

    const hasExistingSchedule = selectedDates.some(date =>
      this.schedules.some(existingSchedule => {
        const existingDate = new Date(existingSchedule.timestamp);
        return !existingSchedule.isDeleted &&
          existingDate.getFullYear() === date.getFullYear() &&
          existingDate.getMonth() === date.getMonth() &&
          existingDate.getDate() === date.getDate();
      })
    );

    if (hasExistingSchedule) {
      toast.error('Một số ngày đã có lịch làm việc');
      return;
    }

    this.isEditMode = false;
    this.selectedDates = selectedDates;

    const minDate = new Date(Math.min(...selectedDates.map(d => d.getTime())));
    const maxDate = new Date(Math.max(...selectedDates.map(d => d.getTime())));

    this.resetForm();

    setTimeout(() => {
      this.scheduleForm.patchValue({
        startDate: minDate,
        endDate: maxDate
      });
    }, 0);

    this.openModal();
  }

  getFormattedDate(date: string | Date): string {
    return new Intl.DateTimeFormat('vi-VN', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    }).format(new Date(date));
  }

  handleEventClick(clickInfo: EventClickArg): void {
    const eventSchedule = clickInfo.event.extendedProps['schedule'] as EmployeeSchedule;

    // Check if clicked date is a weekend
    const scheduleDate = new Date(eventSchedule.timestamp);
    if (scheduleDate.getDay() === 0 || scheduleDate.getDay() === 6) {
      toast.error('Không thể chỉnh sửa lịch làm việc vào ngày cuối tuần');
      return;
    }

    this.isEditMode = true;
    this.selectedSchedule = eventSchedule;
    this.showDateRangePicker = false;

    this.scheduleService.getById(eventSchedule.scheduleID).subscribe({
      next: (response) => {
        if (response.success) {
          const scheduleData = response.data;
          this.scheduleForm.patchValue({
            title: scheduleData.title,
            scheduleType: scheduleData.scheduleType,
            startTime: scheduleData.startTime.substring(0, 5),
            endTime: scheduleData.endTime.substring(0, 5),
            startDate: scheduleData.startDate,
            endDate: scheduleData.endDate
          });
          this.openModal();
        } else {
          toast.error(response.message || 'Lỗi khi tải thông tin lịch làm việc');
        }
      },
      error: (error) => {
        toast.error('Lỗi khi tải thông tin lịch làm việc');
        console.error(error);
      }
    });
  }

  validateWorkingHours(): void {
    const startTime = this.scheduleForm.get('startTime')?.value;
    const endTime = this.scheduleForm.get('endTime')?.value;

    if (startTime && endTime) {
      const workingHours = this.calculateWorkingHours(startTime, endTime);

      // Validate negative working hours
      if (workingHours <= 0) {
        toast.error('Thời gian kết thúc phải sau thời gian bắt đầu');
        return;
      }

      this.showOvertimeWarning = workingHours > this.OVERTIME_THRESHOLD;

      // Auto-switch to OVERTIME if hours exceed threshold
      if (this.showOvertimeWarning &&
        this.scheduleForm.get('scheduleType')?.value !== ScheduleType.OVERTIME) {
        this.scheduleForm.patchValue({ scheduleType: ScheduleType.OVERTIME });
      }
    }
  }

  calculateWorkingHours(startTime: string, endTime: string): number {
    const [startHours, startMinutes] = startTime.split(':').map(Number);
    const [endHours, endMinutes] = endTime.split(':').map(Number);

    const totalStartMinutes = startHours * 60 + startMinutes;
    const totalEndMinutes = endHours * 60 + endMinutes;

    return (totalEndMinutes - totalStartMinutes) / 60;
  }

  onSubmit(): void {
    if (this.scheduleForm.invalid) return;

    const formValue = this.scheduleForm.value as ScheduleFormValue;

    // Validate date range only when creating new schedule with date range
    if (!this.isEditMode && this.selectedDates.length === 0) {
      // Đang dùng createBatch (chọn date range)
      if (!formValue.dateRangeStart || !formValue.dateRangeEnd) {
        toast.error('Vui lòng chọn khoảng thời gian');
        return;
      }
      if (!this.validateDateRange()) {
        return;
      }

      if (!formValue.startDate && formValue.dateRangeStart) {
        formValue.startDate = new Date(formValue.dateRangeStart);
      }
      if (!formValue.endDate && formValue.dateRangeEnd) {
        formValue.endDate = new Date(formValue.dateRangeEnd);
      }
    }

    const workingHours = this.calculateWorkingHours(formValue.startTime, formValue.endTime);

    // Validate working hours
    if (workingHours <= 0) {
      toast.error('Thời gian kết thúc phải sau thời gian bắt đầu');
      return;
    }

    // Validate overtime
    if (workingHours > this.OVERTIME_THRESHOLD && formValue.scheduleType !== ScheduleType.OVERTIME) {
      toast.error('Số giờ làm việc vượt quá 8 giờ, vui lòng chọn loại OVERTIME');
      return;
    }

    this.loading = true;

    if (this.isEditMode && this.selectedSchedule) {
      this.updateSchedule(formValue);
    } else {
      this.createBatchSchedules(formValue);
    }
  }

  private updateSchedule(formValue: ScheduleFormValue): void {
    if (!this.selectedSchedule) return;

    const updateRequest: UpdateEmployeeScheduleRequest = {
      timestamp: this.selectedSchedule.timestamp,
      startTime: formValue.startTime + ':00',
      endTime: formValue.endTime + ':00',
      title: formValue.title,
      scheduleType: formValue.scheduleType,
      startDate: formValue.startDate,
      endDate: formValue.endDate
    };

    this.scheduleService.update(this.selectedSchedule.scheduleID, updateRequest)
      .pipe(finalize(() => { this.loading = false; }))
      .subscribe({
        next: (response) => {
          if (response.success) {
            toast.success(response.message || 'Cập nhật lịch làm việc thành công');
            const index = this.schedules.findIndex(s => s.scheduleID === this.selectedSchedule?.scheduleID);
            if (index !== -1 && response.data) {
              this.schedules[index] = response.data;
              this.loadEvents();
            }
            this.handleCloseModal();
            this.schedulesChanged.emit();
          } else {
            toast.error(response.message || 'Lỗi khi cập nhật lịch làm việc');
          }
        },
        error: (error) => this.handleServerError(error, 'Lỗi khi cập nhật lịch làm việc')
      });
  }

  private createBatchSchedules(formValue: ScheduleFormValue): void {
    let datesToSchedule: Date[] = [];

    if (this.selectedDates.length > 0) {
      // Use the pre-filtered dates (already excludes weekends)
      datesToSchedule = this.selectedDates;
    } else if (formValue.dateRangeStart && formValue.dateRangeEnd) {
      // Get all dates in range
      const start = new Date(formValue.dateRangeStart);
      const end = new Date(formValue.dateRangeEnd);
      const allDates = this.getDatesInRange(start, end);

      // Filter out weekends
      datesToSchedule = allDates.filter(date =>
        date.getDay() !== 0 && date.getDay() !== 6
      );

      if (datesToSchedule.length === 0) {
        toast.error('Không có ngày làm việc hợp lệ trong khoảng thời gian đã chọn (sau khi loại bỏ cuối tuần)');
        this.loading = false;
        return;
      }
    }

    if (datesToSchedule.length === 0) {
      toast.error('Không có ngày nào được chọn để tạo lịch');
      this.loading = false;
      return;
    }

    // Important: Make sure the time is set properly to match the timestamp time
    // This is what's causing your issue
    const startDateWithTime = new Date(Math.min(...datesToSchedule.map(d => d.getTime())));
    startDateWithTime.setHours(0, 0, 0, 0);  // Set to midnight exactly

    const endDateWithTime = new Date(Math.max(...datesToSchedule.map(d => d.getTime())));
    endDateWithTime.setHours(23, 59, 59, 999);  // Set to end of day

    // Create requests with exact timestamp match
    const requests: CreateEmployeeScheduleRequest[] = datesToSchedule.map(date => {
      // Make sure timestamp is exactly at noon
      const localDate = new Date(date);
      localDate.setHours(12, 0, 0, 0);

      return {
        employeeID: this.employeeId,
        timestamp: localDate,
        startTime: formValue.startTime + ':00',
        endTime: formValue.endTime + ':00',
        title: formValue.title,
        scheduleType: formValue.scheduleType,
        // Use precise date range to satisfy validator
        startDate: startDateWithTime,
        endDate: endDateWithTime
      };
    });

    // Debug log to see what's being sent
    console.log('Sending requests:', requests.map(r => ({
      timestamp: r.timestamp,
      startDate: r.startDate,
      endDate: r.endDate
    })));

    this.scheduleService.createBatch(requests)
      .pipe(finalize(() => { this.loading = false; }))
      .subscribe({
        next: (response) => {
          if (response.success) {
            toast.success(response.message || 'Tạo lịch làm việc thành công');
            if (response.data) {
              const mappedSchedules = response.data.map(schedule => ({
                ...schedule,
                timestamp: new Date(schedule.timestamp)
              }));

              this.schedules = [...this.schedules, ...mappedSchedules];
              this.loadEvents();
            }
            this.handleCloseModal();
            this.schedulesChanged.emit();
          } else {
            toast.error(response.message || 'Lỗi khi tạo lịch làm việc');
          }
        },
        error: (error) => this.handleServerError(error, 'Lỗi khi tạo lịch làm việc')
      });
  }

  handleDelete(): void {
    if (this.dialog) {
      this.dialog.closeAll();
    }
    this.dialog.open(this.confirmDeleteModal);
  }

  closeConfirmDelete(): void {
    this.dialog.closeAll();
    // Mở lại modal edit nếu cần
    if (this.isEditMode) {
      this.openModal();
    }
  }

  confirmDelete(): void {
    if (!this.selectedSchedule) return;

    this.loading = true;
    this.scheduleService.delete(this.selectedSchedule.scheduleID)
      .pipe(finalize(() => { this.loading = false; }))
      .subscribe({
        next: (response) => {
          if (response.success) {
            toast.success(response.message || 'Xóa lịch làm việc thành công');
            this.schedules = this.schedules.filter(s => s.scheduleID !== this.selectedSchedule?.scheduleID);
            this.loadEvents();
            this.dialog.closeAll();
            this.schedulesChanged.emit();
          } else {
            toast.error(response.message || 'Lỗi khi xóa lịch làm việc');
          }
        },
        error: (error) => this.handleServerError(error, 'Lỗi khi xóa lịch làm việc')
      });
  }

  private getDatesInRange(start: Date, end: Date): Date[] {
    const dates: Date[] = [];
    const startDate = new Date(start);
    startDate.setHours(0, 0, 0, 0);

    const endDate = new Date(end);
    endDate.setHours(23, 59, 59, 999);

    let currentDate = startDate;
    while (currentDate <= endDate) { // Thay đổi từ < thành <= để bao gồm ngày cuối
      dates.push(new Date(currentDate));
      currentDate = new Date(currentDate.setDate(currentDate.getDate() + 1));
    }
    return dates;
  }

  getFormattedSelectedDates(): string {
    if (this.selectedDates.length === 0) return '';

    if (this.selectedDates.length === 1) {
      return new Intl.DateTimeFormat('vi-VN', {
        weekday: 'long',
        year: 'numeric',
        month: 'long',
        day: 'numeric'
      }).format(this.selectedDates[0]);
    }

    return `${new Intl.DateTimeFormat('vi-VN', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    }).format(this.selectedDates[0])} - ${new Intl.DateTimeFormat('vi-VN', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    }).format(this.selectedDates[this.selectedDates.length - 1])} (${this.selectedDates.length} ngày)`;
  }

  private resetForm(): void {
    this.scheduleForm.reset({
      title: '',
      scheduleType: ScheduleType.REGULAR,
      startTime: '09:00',
      endTime: '17:00',
      dateRangeStart: null,
      dateRangeEnd: null,
      startDate: null,
      endDate: null
    });
    this.showOvertimeWarning = false;
    this.showDateRangeWarning = false;
  }

  private openModal(): void {
    this.dialog.open(this.scheduleModal);
  }

  handleCloseModal(): void {
    this.dialog.closeAll();
    this.resetForm();
    this.selectedDates = [];
    this.selectedSchedule = null;
    this.isEditMode = false;
    this.showDateRangePicker = false;
  }

  getMinDate(): string {
    const today = new Date();
    return today.toISOString().split('T')[0];
  }

  validateDateRange(): boolean {
    const { dateRangeStart, dateRangeEnd } = this.scheduleForm.value;

    if (dateRangeStart && dateRangeEnd) {
      const start = new Date(dateRangeStart);
      start.setHours(0, 0, 0, 0);

      const end = new Date(dateRangeEnd);
      end.setHours(23, 59, 59, 999);

      if (start > end) {
        this.showDateRangeWarning = true;
        return false;
      }

      // Get all dates in range
      const allDates = this.getDatesInRange(start, end);

      // Filter out weekends to get only weekdays
      const dates = allDates.filter(date =>
        date.getDay() !== 0 && date.getDay() !== 6
      );

      if (dates.length === 0) {
        toast.error('Không có ngày làm việc hợp lệ trong khoảng thời gian đã chọn (sau khi loại bỏ cuối tuần)');
        return false;
      }

      // Kiểm tra lịch đã tồn tại
      const hasExistingSchedule = dates.some(date =>
        this.schedules.some(existingSchedule => {
          const existingDate = new Date(existingSchedule.timestamp);
          return !existingSchedule.isDeleted &&
            existingDate.getFullYear() === date.getFullYear() &&
            existingDate.getMonth() === date.getMonth() &&
            existingDate.getDate() === date.getDate();
        })
      );

      if (hasExistingSchedule) {
        toast.error('Một số ngày đã có lịch làm việc');
        return false;
      }

      // Save the filtered dates (excludes weekends)
      this.selectedDates = dates;

      // Update startDate and endDate in the form
      this.scheduleForm.patchValue({
        startDate: start,
        endDate: end
      }, { emitEvent: false });

      this.showDateRangeWarning = false;
      return true;
    }
    return false;
  }

  private handleServerError(error: any, defaultMessage: string = 'Đã xảy ra lỗi'): void {
    // Log the full error for debugging
    console.log('Full error object:', error);

    // Case 1: Error is a BaseResponse directly in the error property
    if (error?.error && typeof error.error === 'object') {
      const baseResponse = error.error as BaseResponse<any>;
      if (baseResponse.message) {
        toast.error(baseResponse.message);
        return;
      }
    }

    // Case 2: Error is a BaseResponse directly
    if (error && !error.error && error.message) {
      toast.error(error.message);
      return;
    }

    // Case 3: Error contains a message string directly
    if (error?.message && typeof error.message === 'string') {
      toast.error(error.message);
      return;
    }

    // Case 4: Handle errors array if present
    if (error?.errors && Array.isArray(error.errors) && error.errors.length > 0) {
      (error.errors as string[]).forEach((err: string) => toast.error(err));
      return;
    }

    // Fallback to default error message if none of the above cases match
    toast.error(defaultMessage);
  }
}