import { NgModule } from '@angular/core';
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
import { jwtGoogleInterceptor } from 'src/app/core/interceptor/jwt-google.interceptor';
import { jwtInterceptor } from 'src/app/core/interceptor/jwt.interceptor';
import { CreateOrganizationDialogComponent } from './components/organization/create-organization-dialog.component';
import { ConfirmationDialogComponent } from './components/organization/confirmation-dialog.component';
import { UpdateOrganizationDialogComponent } from './components/organization/update-organization-dialog.component';
import { CompanyComponent } from './pages/company/company.component';
import { CreateCompanyDialogComponent } from './components/company/create-company-dialog.component';
import { UpdateCompanyDialogComponent } from './components/company/update-company-dialog.component';
import { OrganizationDetailsDialogComponent } from './components/organization/organization-details-dialog.component';
import { CompanyDetailsDialogComponent } from './components/company/company-details-dialog.component';

@NgModule({
  declarations: [
    CustomerComponent,
    DashboardComponent,
    CreateOrganizationDialogComponent,
    ConfirmationDialogComponent,
    UpdateOrganizationDialogComponent,
    CompanyComponent,
    CreateCompanyDialogComponent,
    UpdateCompanyDialogComponent,
    OrganizationDetailsDialogComponent,
    CompanyDetailsDialogComponent,
  ],
  imports: [
    CommonModule,
    CustomerRoutingModule,
    ReactiveFormsModule,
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
  ],
  providers: [provideHttpClient(withInterceptors([jwtInterceptor, errorInterceptor, jwtGoogleInterceptor]))],
  exports: [CompanyDetailsDialogComponent, OrganizationDetailsDialogComponent],
})
export class CustomerModule {}
