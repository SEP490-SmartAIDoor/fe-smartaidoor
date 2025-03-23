import { NgModule } from '@angular/core';
import { DashboardRoutingModule } from './dashboard-routing.module';
import { CommonModule } from '@angular/common';
import { DeviceComponent } from './pages/device/device.component';
import { TuiRoot } from '@taiga-ui/core';
import { TuiInputDateModule } from '@taiga-ui/legacy';
import { SubscriptionComponent } from './pages/subscription/subscription.component';
import { CompanyModelComponent } from './pages/company-models/company-models.component';
import { FormsModule } from '@angular/forms';

@NgModule({
  imports: [
    DashboardRoutingModule,
    CommonModule,
    DeviceComponent,
    SubscriptionComponent,
    TuiRoot,
    TuiInputDateModule,
    CompanyModelComponent,
    FormsModule,
  ],
})
export class DashboardModule {}
