import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { CustomerComponent } from './customer.component';
import { DashboardComponent } from './pages/dashboard/dashboard.component';
import { CompanyComponent } from './pages/company/company.component';
import { EmployeeComponent } from './pages/employee/employee.component';
import { EmployeeDetailComponent } from './pages/employee/employee-detail/employee-detail.component';
import { RoomComponent } from './pages/employee/room/room.component';
import { GateComponent } from './pages/employee/gate/gate.component';
import { AccessLogComponent } from './pages/access-log/access-log.component';
import { AccessLogCompanyComponent } from './pages/access-log/access-log-company/access-log-company.component';
import { AccessLogComponent as AccessLogByGate } from './pages/employee/access-log/access-log.component';
import { FaceApprovalComponent } from './pages/face-approval/face-approval.component';
import { CompanyModelComponent } from './pages/company-models/company-models.component';
import { OrderComponent } from './pages/order/order.component';
import { InvoiceComponent } from './pages/invoice/invoice.component';
import { OvertimeApprovalComponent } from './pages/overtime-approval/overtime-approval.component';

const routes: Routes = [
  {
    path: '',
    component: CustomerComponent,
    children: [
      { path: '', redirectTo: 'dashboard', pathMatch: 'full' },
      { path: 'dashboard', component: DashboardComponent },
      { path: 'companies', component: CompanyComponent },
      { path: 'access-logs', component: AccessLogComponent },
      { path: 'access-log-company', component: AccessLogCompanyComponent },
      { path: 'companies/:organizationId', component: CompanyComponent },
      { path: 'employee', component: EmployeeComponent },
      { path: 'employees/:companyId', component: EmployeeComponent },
      { path: 'employee-details', component: EmployeeDetailComponent },
      { path: 'employee-details/:employeeId', component: EmployeeDetailComponent },
      { path: 'face-approval', component: FaceApprovalComponent },
      { path: 'company-model', component: CompanyModelComponent },
      { path: 'room', component: RoomComponent },
      { path: 'room/:companyId', component: RoomComponent },
      { path: 'gate', component: GateComponent },
      { path: 'gate/:roomId', component: GateComponent },
      { path: 'access-log', component: AccessLogByGate },
      { path: 'access-log/:gateId', component: AccessLogByGate },
      { path: 'orders', component: OrderComponent },
      { path: 'invoice/:companyId', component: InvoiceComponent },
      { path: 'overtime-approval', component: OvertimeApprovalComponent },
      { path: '**', redirectTo: 'errors/404' },
    ],
  },
];
@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule],
})
export class CustomerRoutingModule {}
