import { NgModule } from '@angular/core';
import { DashboardRoutingModule } from './dashboard-routing.module';
import { CommonModule } from '@angular/common';
import { DeviceComponent } from './pages/nft/device/device.component';
import { TuiRoot } from '@taiga-ui/core';
import { TuiInputDateModule } from '@taiga-ui/legacy';
import { SubscriptionComponent } from './pages/subscription/subscription.component';

@NgModule({
  imports: [
    DashboardRoutingModule,
    CommonModule,
    DeviceComponent,
    SubscriptionComponent,
    TuiRoot,
    TuiInputDateModule
  ],
})
export class DashboardModule { }