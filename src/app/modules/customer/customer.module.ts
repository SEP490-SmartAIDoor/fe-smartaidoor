import { CUSTOM_ELEMENTS_SCHEMA, NgModule } from '@angular/core';
import { CommonModule, DatePipe } from '@angular/common';
import { CustomerComponent } from './customer.component';
import { CustomerRoutingModule } from './customer-routing.module';
import { RouterModule } from '@angular/router';
import { DashboardComponent } from './pages/dashboard/dashboard.component';
import { TuiButton, TuiDialog, TuiLabel, TuiPopup, TuiRoot, TuiTextfield, TuiTitle } from '@taiga-ui/core';
import { TuiDrawer } from '@taiga-ui/kit';
import { FormsModule, ReactiveFormsModule } from '@angular/forms';
import { TuiRepeatTimes } from '@taiga-ui/cdk';
import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { errorInterceptor } from 'src/app/core/interceptor/error.interceptor';
import { jwtInterceptor } from 'src/app/core/interceptor/jwt.interceptor';
import { CreateOrganizationDialogComponent } from './components/organization/create-organization-dialog.component';
import { ConfirmationDialogComponent } from './components/organization/confirmation-dialog.component';
import { UpdateOrganizationDialogComponent } from './components/organization/update-organization-dialog.component';
import { CompanyComponent } from './pages/company/company.component';
import { CreateCompanyDialogComponent } from './components/company/create-company-dialog.component';
import { UpdateCompanyDialogComponent } from './components/company/update-company-dialog.component';
import { AngularSvgIconModule } from 'angular-svg-icon';
import { EmployeeComponent } from './pages/employee/employee.component';
import { EmployeeDetailComponent } from './pages/employee/employee-detail/employee-detail.component';
import { FullCalendarModule } from '@fullcalendar/angular';
import { OrganizationDetailsDialogComponent } from './components/organization/organization-details-dialog.component';
import { CompanyDetailsDialogComponent } from './components/company/company-details-dialog.component';
import { NzModalModule } from 'ng-zorro-antd/modal';
import { NzMessageModule } from 'ng-zorro-antd/message';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzDatePickerModule } from 'ng-zorro-antd/date-picker';
import { NzFormModule } from 'ng-zorro-antd/form';
import { NzInputModule } from 'ng-zorro-antd/input';
import { NzSelectModule } from 'ng-zorro-antd/select';
import { NzTimePickerModule } from 'ng-zorro-antd/time-picker';
import { NZ_I18N, vi_VN } from 'ng-zorro-antd/i18n';
import { WorkScheduleCalendarComponent } from './pages/employee/employee-schedule/work-schedule-calendar.component';
import { RoomComponent } from './pages/employee/room/room.component';
import { GateComponent } from './pages/employee/gate/gate.component';
import { AccessLogComponent } from './pages/employee/access-log/access-log.component';
import { AccessLogComponent as PageAccessLog } from './pages/access-log/access-log.component';
import { AccessLogCompanyComponent } from './pages/access-log/access-log-company/access-log-company.component';
import { OrderDetailsDialogComponent } from './components/company/order-details-dialog.component';
import { FaceApprovalComponent } from './pages/face-approval/face-approval.component';
import { CompanyModelComponent } from './pages/company-models/company-models.component';
import { OrganizationMembersDialogComponent } from './components/organization/organization-members-dialog.component';
import { OrderComponent } from './pages/order/order.component';
import { InvoiceComponent } from './pages/invoice/invoice.component';
import { InvoiceDetailsDialogComponent } from './components/company/invoice-details-dialog.component';
import { OvertimeApprovalComponent } from './pages/overtime-approval/overtime-approval.component';
import { FlatpickrDirective, provideFlatpickrDefaults } from 'angularx-flatpickr';
import { Vietnamese } from 'flatpickr/dist/l10n/vn.js';
import { ScrollingModule } from '@angular/cdk/scrolling';

@NgModule({
  declarations: [
    EmployeeDetailComponent,
    EmployeeComponent,
    CustomerComponent,
    DashboardComponent,
    CreateOrganizationDialogComponent,
    ConfirmationDialogComponent,
    UpdateOrganizationDialogComponent,
    CompanyComponent,
    CreateCompanyDialogComponent,
    UpdateCompanyDialogComponent,
    OrganizationDetailsDialogComponent,
    WorkScheduleCalendarComponent,
    CompanyDetailsDialogComponent,
    RoomComponent,
    GateComponent,
    AccessLogComponent,
    PageAccessLog,
    AccessLogCompanyComponent,
    OrderDetailsDialogComponent,
    FaceApprovalComponent,
    CompanyModelComponent,
    OrganizationMembersDialogComponent,
    OrderComponent,
    InvoiceComponent,
    InvoiceDetailsDialogComponent,
    OvertimeApprovalComponent,
  ],
  imports: [
    CommonModule,
    FullCalendarModule,
    CustomerRoutingModule,
    ReactiveFormsModule,
    AngularSvgIconModule,
    FormsModule,
    RouterModule,
    TuiDrawer,
    TuiPopup,
    TuiButton,
    TuiLabel,
    TuiTitle,
    TuiTextfield as any,
    TuiPopup,
    TuiRoot,
    TuiDialog,
    TuiRepeatTimes,
    DatePipe,
    NzModalModule,
    NzMessageModule,
    NzButtonModule,
    NzFormModule,
    NzInputModule,
    NzSelectModule,
    NzTimePickerModule,
    NzDatePickerModule,
    FlatpickrDirective,
    ScrollingModule,
  ],
  providers: [
    provideHttpClient(withInterceptors([jwtInterceptor, errorInterceptor])),
    { provide: NZ_I18N, useValue: vi_VN },
    DatePipe,
    provideFlatpickrDefaults({
      dateFormat: 'Y-m-d',
      altInput: true,
      altFormat: 'd/m/Y',
      convertModelValue: true,
      locale: Vietnamese,
    }),
  ],
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
})
export class CustomerModule {}
