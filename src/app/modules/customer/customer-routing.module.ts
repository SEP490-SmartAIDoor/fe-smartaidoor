import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { CustomerComponent } from './customer.component';
import { DashboardComponent } from './pages/dashboard/dashboard.component';
import { CompanyComponent } from './pages/company/company.component';
import { EmployeeComponent } from './pages/employee/employee.component';
import { EmployeeDetailComponent } from './pages/employee/employee-detail/employee-detail.component';

const routes: Routes = [
  {
    path: '',
    component: CustomerComponent,
    children: [
      { path: '', redirectTo: 'dashboard', pathMatch: 'full' },
      { path: 'dashboard', component: DashboardComponent },
      { path: 'companies', component: CompanyComponent },
      { path: 'companies/:organizationId', component: CompanyComponent },
      { path: 'employee', component: EmployeeComponent },
      { path: 'employees/:companyId', component: EmployeeComponent },
      { path: 'employee-details', component: EmployeeDetailComponent },
      { path: 'employee-details/:employeeId', component: EmployeeDetailComponent },
      { path: '**', redirectTo: 'errors/404' },
    ],
  },
];
@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule],
})
export class CustomerRoutingModule {}
