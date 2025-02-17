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
}

@Component({
  selector: 'app-work-schedule-calendar',
  template: `
    <full-calendar [options]="calendarOptions"></full-calendar>

<!-- Modal for Create/Update Schedule -->
<ng-template #scheduleModal>
  <div class="fixed inset-0 z-50 flex items-center justify-center">
    <!-- Backdrop -->
    <div class="fixed inset-0 bg-gray-500/75 dark:bg-gray-900/90"></div>
    <!-- Modal content -->
    <div class="relative z-50 w-full max-w-md rounded-lg bg-white p-6 shadow-xl dark:bg-[#1a1b1e]">
      <!-- Header with Delete button -->
      <div class="mb-4 flex items-center justify-between">
        <h2 class="text-lg font-medium text-gray-900 dark:text-white">
          {{ isEditMode ? 'Cập nhật lịch làm việc' : 'Tạo lịch làm việc' }}
        </h2>
        <div class="flex items-center gap-2">
          <button
            *ngIf="isEditMode"
            type="button"
            (click)="handleDelete()"
            class="inline-flex items-center gap-1.5 rounded-md bg-red-50 px-3 py-2 text-sm font-medium text-red-600
                   hover:bg-red-100 dark:bg-red-500/10 dark:text-red-500 dark:hover:bg-red-500/20">
            <svg>...</svg>
            Xóa
          </button>
          <button
            type="button"
            (click)="handleCloseModal()"
            class="inline-flex h-8 w-8 items-center justify-center rounded-full text-gray-500
                   hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200">
            <svg>...</svg>
          </button>
        </div>
      </div>

      <!-- Form Content -->
      <form [formGroup]="scheduleForm" (ngSubmit)="onSubmit()" class="space-y-4">
        <!-- Title -->
        <div>
          <label for="title" class="block text-sm font-medium text-gray-700 dark:text-gray-200">Tiêu đề</label>
          <input
            id="title"
            type="text"
            formControlName="title"
            class="mt-1 block w-full rounded-md border border-gray-300 bg-white p-2 text-gray-900
                   placeholder:text-gray-400 focus:border-blue-500 focus:ring-1 focus:ring-blue-500
                   dark:border-gray-700 dark:bg-[#25262b] dark:text-white dark:placeholder-gray-400
                   dark:focus:border-blue-500"
          />
          <div *ngIf="scheduleForm.get('title')?.errors?.['required'] && scheduleForm.get('title')?.touched"
               class="mt-1 text-sm text-red-600 dark:text-red-400">
            Vui lòng nhập tiêu đề
          </div>
        </div>

        <!-- Schedule Type -->
        <div>
          <label for="scheduleType" class="block text-sm font-medium text-gray-700 dark:text-gray-200">Loại lịch</label>
          <select
            id="scheduleType"
            formControlName="scheduleType"
            class="mt-1 block w-full rounded-md border border-gray-300 bg-white p-2 text-gray-900
                   focus:border-blue-500 focus:ring-1 focus:ring-blue-500
                   dark:border-gray-700 dark:bg-[#25262b] dark:text-white">
            <option class="bg-white dark:bg-[#25262b]" [value]="ScheduleType.REGULAR">Regular</option>
            <option class="bg-white dark:bg-[#25262b]" [value]="ScheduleType.OVERTIME">Overtime</option>
            <option class="bg-white dark:bg-[#25262b]" [value]="ScheduleType.TEMPORARY">Temporary</option>
          </select>
        </div>

        <!-- Time Range -->
        <div class="grid grid-cols-2 gap-4">
          <div>
            <label for="startTime" class="block text-sm font-medium text-gray-700 dark:text-gray-200">Giờ bắt đầu</label>
            <input
              id="startTime"
              type="time"
              formControlName="startTime"
              class="mt-1 block w-full rounded-md border border-gray-300 bg-white p-2 text-gray-900
                     focus:border-blue-500 focus:ring-1 focus:ring-blue-500
                     dark:border-gray-700 dark:bg-[#25262b] dark:text-white"
            />
          </div>
          <div>
            <label for="endTime" class="block text-sm font-medium text-gray-700 dark:text-gray-200">Giờ kết thúc</label>
            <input
              id="endTime"
              type="time"
              formControlName="endTime"
              class="mt-1 block w-full rounded-md border border-gray-300 bg-white p-2 text-gray-900
                     focus:border-blue-500 focus:ring-1 focus:ring-blue-500
                     dark:border-gray-700 dark:bg-[#25262b] dark:text-white"
            />
          </div>
        </div>

        <!-- Working Hours Warning -->
        <div *ngIf="showOvertimeWarning" class="text-sm text-yellow-600 dark:text-yellow-400">
          Số giờ làm việc vượt quá 8 giờ, loại lịch phải là OVERTIME
        </div>

        <!-- Selected Dates -->
        <div *ngIf="!isEditMode">
          <label for="selectedDates" class="block text-sm font-medium text-gray-700 dark:text-gray-200">
            Ngày được chọn
          </label>
          <div id="selectedDates" class="mt-1 text-sm text-gray-600 dark:text-gray-400">
            {{ getFormattedSelectedDates() }}
          </div>
        </div>

        <!-- Form Actions -->
        <div class="mt-6 flex justify-end space-x-3">
          <button
            type="button"
            (click)="handleCloseModal()"
            class="rounded-md border border-gray-300 px-4 py-2 text-sm text-gray-700 hover:bg-gray-50
                   dark:border-gray-600 dark:text-gray-300 dark:hover:bg-gray-700">
            Hủy
          </button>
          <button
            type="submit"
            [disabled]="scheduleForm.invalid || loading || (showOvertimeWarning && scheduleForm.get('scheduleType')?.value !== ScheduleType.OVERTIME)"
            class="rounded-md bg-blue-600 px-4 py-2 text-sm text-white hover:bg-blue-700
                   disabled:opacity-50 dark:bg-blue-600 dark:hover:bg-blue-700">
            {{ loading ? 'Đang lưu...' : 'Lưu' }}
          </button>
        </div>
      </form>
    </div>
  </div>
</ng-template>

<!-- Confirm Delete Modal -->
<ng-template #confirmDeleteModal>
  <div class="fixed inset-0 z-50 flex items-center justify-center">
    <div class="fixed inset-0 bg-gray-500/75 dark:bg-gray-900/90"></div>
    <div class="relative z-50 w-full max-w-sm rounded-lg bg-white p-6 shadow-xl dark:bg-[#1a1b1e]">
      <div class="mb-4 text-center">
        <div class="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-red-100 dark:bg-red-500/10">
          <svg class="text-red-600 dark:text-red-500">...</svg>
        </div>
        <h3 class="mb-2 text-lg font-medium text-gray-900 dark:text-white">Xác nhận xóa</h3>
        <p class="text-sm text-gray-500 dark:text-gray-400">
          Bạn có chắc chắn muốn xóa lịch làm việc này không? Hành động này không thể hoàn tác.
        </p>
      </div>
      <div class="flex justify-end space-x-3">
        <button
          type="button"
          (click)="closeConfirmDelete()"
          class="rounded-md border border-gray-300 px-4 py-2 text-sm text-gray-700 hover:bg-gray-50
                 dark:border-gray-600 dark:text-gray-300 dark:hover:bg-gray-700">
          Hủy
        </button>
        <button
          type="button"
          [disabled]="loading"
          (click)="confirmDelete()"
          class="rounded-md bg-red-600 px-4 py-2 text-sm text-white hover:bg-red-700
                 disabled:opacity-50 dark:bg-red-600 dark:hover:bg-red-700">
          {{ loading ? 'Đang xóa...' : 'Xóa' }}
        </button>
      </div>
    </div>
  </div>
</ng-template>
`,
styles: [`
  :host ::ng-deep {
    /* Calendar container */
    .fc {
      border-radius: 0.5rem;

      /* Light mode */
      background-color: white;
      color: #374151;

      /* Dark mode */
      .dark & {
        background-color: rgb(17, 17, 17);
        color: rgb(229, 229, 229);
      }
    }

    /* Modern Button Styles */
    .fc .fc-button {
      @apply rounded-lg border-0 px-4 py-2 font-medium shadow-sm transition-all;
      margin: 0 2px;
    }

    .fc .fc-button-primary {
      /* Light mode */
      background-color: white;
      color: #374151;
      border: 1px solid #e5e7eb;

      &:hover {
        background-color: #f9fafb;
      }

      /* Dark mode */
      .dark & {
        background-color: rgb(31, 41, 55);
        color: rgb(229, 229, 229);
        border-color: rgb(75, 85, 99);

        &:hover {
          background-color: rgb(55, 65, 81);
        }
      }
    }

    /* Button Group Styles */
    .fc .fc-button-group {
      @apply gap-1;

      .fc-button {
        margin: 0;
        border-radius: 0;

        &:first-child {
          @apply rounded-l-lg;
        }

        &:last-child {
          @apply rounded-r-lg;
        }
      }
    }

    /* Active Button State */
    .fc .fc-button-active {
      background-color: rgb(37, 99, 235) !important;
      border-color: rgb(37, 99, 235) !important;
      color: white !important;

      &:hover {
        background-color: rgb(29, 78, 216) !important;
      }

      .dark & {
        background-color: rgb(59, 130, 246) !important;
        border-color: rgb(59, 130, 246) !important;
      }
    }

    /* Today Button */
    .fc .fc-today-button {
      @apply bg-blue-600 text-white;

      &:disabled {
        @apply opacity-50 cursor-not-allowed;
      }

      &:not(:disabled):hover {
        @apply bg-blue-700;
      }
    }

    /* Toolbar Spacing */
    .fc .fc-toolbar {
      @apply gap-4 mb-4;
      justify-content: space-between !important;
    }

    /* List View Styles */
    .fc-list {
      border: none !important;

      .fc-list-day-cushion {
        /* Light mode */
        background-color: #f9fafb !important;
        padding: 1rem !important;

        /* Dark mode */
        .dark & {
          background-color: rgb(31, 41, 55) !important;
        }
      }

      .fc-list-event {
        cursor: pointer;

        &:hover td {
          /* Light mode */
          background-color: #f9fafb;

          /* Dark mode */
          .dark & {
            background-color: rgb(31, 41, 55);
          }
        }

        td {
          padding: 1rem !important;
          border-color: #e5e7eb !important;

          .dark & {
            border-color: rgb(75, 85, 99) !important;
          }
        }
      }

      .fc-list-day-text,
      .fc-list-day-side-text {
        font-size: 1rem;
        font-weight: 500;

        /* Light mode */
        color: #374151;

        /* Dark mode */
        .dark & {
          color: rgb(229, 229, 229);
        }
      }

      .fc-list-event-title {
        font-weight: 500;
      }

      .fc-list-event-time {
        width: 150px;
        font-size: 0.875rem;
        color: #6b7280;

        .dark & {
          color: rgb(156, 163, 175);
        }
      }
    }

    /* Table Styles */
    .fc-theme-standard td,
    .fc-theme-standard th {
      border-color: #e5e7eb;

      .dark & {
        border-color: rgb(75, 85, 99);
      }
    }

    /* Header Styles */
    .fc .fc-col-header {
      background-color: #f9fafb;

      .dark & {
        background-color: rgb(31, 41, 55);
      }
    }

    .fc .fc-col-header-cell {
      padding: 1rem;
      font-weight: 500;
      color: #374151;

      .dark & {
        color: rgb(229, 229, 229);
      }
    }

    /* Day Cell Styles */
    .fc-daygrid-day {
      transition: background-color 0.2s;

      &:hover:not(.fc-day-other):not(.weekend-day):not(.past-day) {
        background-color: #f9fafb;

        .dark & {
          background-color: rgb(31, 41, 55);
        }
      }
    }

    /* Disabled Days */
    .weekend-day,
    .past-day {
      background-color: #f3f4f6 !important;
      opacity: 0.7;
      cursor: not-allowed !important;

      .dark & {
        background-color: rgb(31, 41, 55) !important;
      }
    }

    /* Events Styles */
    .fc-event {
      border: none;
      padding: 2px 4px;
      margin: 1px 0;
      border-radius: 4px;
    }

    .bg-blue-500 {
      background-color: rgb(59, 130, 246) !important;
    }

    .bg-orange-500 {
      background-color: rgb(249, 115, 22) !important;
    }

    .bg-purple-500 {
      background-color: rgb(168, 85, 247) !important;
    }

    /* Today Highlight */
    .fc .fc-day-today {
      background-color: rgba(59, 130, 246, 0.05) !important;

      .dark & {
        background-color: rgba(59, 130, 246, 0.1) !important;
      }
    }

    /* Selected Day Highlight */
    .fc-highlight {
      background-color: rgba(59, 130, 246, 0.1) !important;

      .dark & {
        background-color: rgba(59, 130, 246, 0.15) !important;
      }
    }

    /* Empty List Message */
    .fc-list-empty {
      background: none !important;
      padding: 2rem !important;
      color: #6b7280;
      font-size: 0.875rem;

      .dark & {
        color: rgb(156, 163, 175);
      }
    }
  }
`]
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
          this.resetForm();
          this.openModal();
        }
      }
    },
    // Style cho ngày không hợp lệ nhưng vẫn cho phép chọn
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
        titleFormat: { year: 'numeric', month: 'long', day: '2-digit' },
        displayEventTime: true,
        displayEventEnd: true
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
      endTime: ['17:00', [Validators.required]]
    });

    // Subscribe to form changes
    this.scheduleForm.valueChanges.subscribe(() => {
      this.validateWorkingHours();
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
        // Create date from the timestamp and normalize it to local midnight
        const timestamp = new Date(schedule.timestamp);
        const normalizedDate = new Date(
          timestamp.getFullYear(),
          timestamp.getMonth(),
          timestamp.getDate()
        );

        const [startHours, startMinutes] = schedule.startTime.split(':').map(Number);
        const [endHours, endMinutes] = schedule.endTime.split(':').map(Number);

        const start = new Date(normalizedDate);
        start.setHours(startHours, startMinutes, 0);

        const end = new Date(normalizedDate);
        end.setHours(endHours, endMinutes, 0);

        return {
          id: schedule.scheduleID,
          title: this.formatEventTitle(schedule),
          start: start.toISOString(),
          end: end.toISOString(),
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
    // Kiểm tra ngày bắt đầu và kết thúc có phải cuối tuần không
    const selectedDates = this.getDatesInRange(selectInfo.start, selectInfo.end);

    // Check for weekend days
    this.hasWeekendDays = selectedDates.some(date =>
      date.getDay() === 0 || date.getDay() === 6
    );

    if (this.hasWeekendDays) {
      toast.error('Không thể tạo lịch làm việc vào ngày cuối tuần');
      return;
    }

    // Sửa lại cách kiểm tra existing schedules
    const hasExistingSchedule = selectedDates.some(date =>
      this.schedules.some(existingSchedule =>
        // Chỉ kiểm tra các lịch chưa bị xóa
        !existingSchedule.isDeleted &&
        new Date(existingSchedule.timestamp).toDateString() === date.toDateString()
      )
    );

    if (hasExistingSchedule) {
      toast.error('Một số ngày đã có lịch làm việc');
      return;
    }

    this.isEditMode = false;
    this.selectedDates = selectedDates;
    this.resetForm();
    this.openModal();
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

    this.scheduleService.getById(eventSchedule.scheduleID).subscribe({
      next: (response) => {
        if (response.success) {
          const scheduleData = response.data;
          this.scheduleForm.patchValue({
            title: scheduleData.title,
            scheduleType: scheduleData.scheduleType,
            startTime: scheduleData.startTime.substring(0, 5),
            endTime: scheduleData.endTime.substring(0, 5)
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
      scheduleType: formValue.scheduleType
    };

    this.scheduleService.update(this.selectedSchedule.scheduleID, updateRequest)
      .pipe(finalize(() => this.loading = false))
      .subscribe({
        next: (response) => {
          if (response.success) {
            toast.success(response.message || 'Cập nhật lịch làm việc thành công');
            // Cập nhật lại local data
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
        error: (error) => {
          toast.error('Lỗi khi cập nhật lịch làm việc');
          console.error(error);
        }
      });
  }

  private createBatchSchedules(formValue: ScheduleFormValue): void {
    const requests: CreateEmployeeScheduleRequest[] = this.selectedDates
      .filter(date => date.getDay() !== 0 && date.getDay() !== 6)
      .map(date => {
        // Set the time to noon (12:00) in the local timezone to avoid date shifting
        const localDate = new Date(date);
        localDate.setHours(12, 0, 0, 0);

        return {
          employeeID: this.employeeId,
          timestamp: localDate, // Send Date object directly
          startTime: formValue.startTime + ':00',
          endTime: formValue.endTime + ':00',
          title: formValue.title,
          scheduleType: formValue.scheduleType
        };
      });

    this.scheduleService.createBatch(requests)
      .pipe(finalize(() => this.loading = false))
      .subscribe({
        next: (response) => {
          if (response.success) {
            toast.success(response.message || 'Tạo lịch làm việc thành công');
            if (response.data) {
              // Ensure dates are properly handled when receiving response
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
        error: (error) => {
          toast.error('Lỗi khi tạo lịch làm việc');
          console.error(error);
        }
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
      .pipe(finalize(() => this.loading = false))
      .subscribe({
        next: (response: BaseResponse<boolean>) => {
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
        error: (error: any) => {
          toast.error('Lỗi khi xóa lịch làm việc');
          console.error(error);
        }
      });
  }

  private getDatesInRange(start: Date, end: Date): Date[] {
    const dates: Date[] = [];
    const startDate = new Date(start.getFullYear(), start.getMonth(), start.getDate());
    const endDate = new Date(end.getFullYear(), end.getMonth(), end.getDate());

    let currentDate = startDate;
    while (currentDate < endDate) {
      // Thêm tất cả các ngày vào mảng, không lọc cuối tuần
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
      endTime: '17:00'
    });
    this.showOvertimeWarning = false;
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
  }
}