import { Component, Input, OnChanges, SimpleChanges } from '@angular/core';
import { CalendarOptions } from '@fullcalendar/core';
import dayGridPlugin from '@fullcalendar/daygrid';
import timeGridPlugin from '@fullcalendar/timegrid';
import interactionPlugin from '@fullcalendar/interaction';
import { EmployeeScheduleResponse } from 'src/app/modules/uikit/pages/table/model/responses/employee-schedule-response';

@Component({
  selector: 'app-work-schedule-calendar',
  template: `<full-calendar [options]="calendarOptions"></full-calendar>`,
})
export class WorkScheduleCalendarComponent implements OnChanges {
  @Input() schedules: EmployeeScheduleResponse[] = [];

  calendarOptions: CalendarOptions = {
    plugins: [dayGridPlugin, timeGridPlugin, interactionPlugin],
    initialView: 'dayGridMonth',
    headerToolbar: {
      left: 'prev,next today',
      center: 'title',
      right: 'dayGridMonth,timeGridWeek,timeGridDay'
    },
    eventDidMount: (arg) => {
      arg.el.style.whiteSpace = 'normal';
      arg.el.style.overflowWrap = 'break-word';
    },
    events: []
  };

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['schedules'] && this.schedules) {
      // Chuyển đổi danh sách schedules thành các sự kiện cho FullCalendar
      this.calendarOptions.events = this.schedules.map(schedule => {
        const startDate = new Date(schedule.timestamp);
        // Tính toán thời gian kết thúc dựa trên số giờ làm việc
        const endDate = new Date(startDate);
        endDate.setHours(startDate.getHours() + schedule.workingHours);
        return {
          title: `${schedule.scheduleType} (${schedule.workingHours} giờ)`,
          start: startDate.toISOString(),
          end: endDate.toISOString(),
          allDay: false
        };
      });
    }
  }
}
