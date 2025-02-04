import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { CustomerComponent } from './customer.component';
import { CustomerRoutingModule } from './customer-routing.module';
import { RouterModule } from '@angular/router';
import { DashboardComponent } from './pages/dashboard/dashboard.component';
import { TuiButton, TuiDialog, TuiLabel, TuiPopup, TuiRoot, TuiTextfield, TuiTitle } from '@taiga-ui/core';
import { TuiDrawer } from '@taiga-ui/kit';
import { ReactiveFormsModule } from '@angular/forms';
import { TuiRepeatTimes } from '@taiga-ui/cdk';

@NgModule({
  declarations: [CustomerComponent, DashboardComponent],
  imports: [
    CommonModule,
    CustomerRoutingModule,
    RouterModule,
    TuiDrawer,
    TuiPopup,
    TuiButton,
    TuiLabel,
    TuiTitle,
    TuiTextfield as any,
    ReactiveFormsModule,
    TuiPopup,
    TuiRoot,
    TuiDialog,
    TuiRepeatTimes,
  ],
})
export class CustomerModule {}
