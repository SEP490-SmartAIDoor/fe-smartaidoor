import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { AuthGuard } from '../../core/guards/auth.guard';
import { ManagerDashboardComponent } from './manager.component';
import { ManagerLayoutComponent } from './manager-layout.component';
import { UserManagerComponent } from './pages/user-manager/user-manager.component';
import { OrderManagerComponent } from './pages/order-manager/order-manager.component';

const routes: Routes = [
  {
    path: '',
    canActivate: [AuthGuard],
    data: { role: 'MANAGER' },
    component: ManagerLayoutComponent,
    children: [
      { path: '', redirectTo: 'dashboard', pathMatch: 'full' },
      { path: 'dashboard', component: ManagerDashboardComponent },
      { path: 'user-manager', component: UserManagerComponent},
      { path: 'order-manager', component: OrderManagerComponent},
    ]
  }
];

@NgModule({
  imports: [
    RouterModule.forChild(routes),
    ManagerLayoutComponent,
    UserManagerComponent,
    OrderManagerComponent
  ]
  ,
  exports: [RouterModule]
})
export class ManagerRoutingModule { }