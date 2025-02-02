import { NgModule } from '@angular/core';
import { DashboardRoutingModule } from './dashboard-routing.module';
import { CommonModule } from '@angular/common';
import { DeviceComponent } from './pages/nft/device/device.component';

@NgModule({
  imports: [DashboardRoutingModule, CommonModule, DeviceComponent],
})
export class DashboardModule {}
