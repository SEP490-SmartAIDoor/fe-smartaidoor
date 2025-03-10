import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { AuthGuard } from '../../core/guards/auth.guard';
import { UserManagerComponent } from './pages/user-manager/user-manager.component';
import { OrderManagerComponent } from './pages/order-manager/order-manager.component';
import { ManagerComponent } from './manager.component';

const routes: Routes = [
  {
    path: '',
    canActivate: [AuthGuard],
    data: { role: 'MANAGER' },
    component: ManagerComponent,
    children: [
      { path: '', redirectTo: 'user-manager', pathMatch: 'full' },
      { path: 'user-manager', component: UserManagerComponent },
      { path: 'order-manager', component: OrderManagerComponent },
      { path: '**', redirectTo: 'errors/404' },
    ],
  },
];

@NgModule({
  imports: [RouterModule.forChild(routes), UserManagerComponent, OrderManagerComponent],
  exports: [RouterModule],
})
export class ManagerRoutingModule {}
