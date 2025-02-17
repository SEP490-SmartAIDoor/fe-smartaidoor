// src/app/modules/manager/manager.module.ts
import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ManagerRoutingModule } from './manager-routing.module';
import { RouterModule } from '@angular/router';
import { ManagerDashboardComponent } from './manager.component';

@NgModule({
  declarations: [ManagerDashboardComponent],
  imports: [CommonModule, ManagerRoutingModule, RouterModule],
})
export class ManagerModule {}
