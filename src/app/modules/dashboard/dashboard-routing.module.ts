import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { DashboardComponent } from './dashboard.component';
import { NftComponent } from './pages/nft/nft.component';
import { UserComponent } from './pages/user/user.component';
import { SubscriptionComponent } from './pages/subscription/subscription.component';
import { DeviceComponent } from './pages/device/device.component';
import { CompanyModelComponent } from './pages/company-models/company-models.component';
import { AdminDashboardComponent } from './pages/admin-dashboard/admin-dashboard.component';
import { UserDeviceComponent } from './pages/user-device/user-device.component';

const routes: Routes = [
  {
    path: '',
    component: DashboardComponent,
    data: { role: 'ADMIN' },
    children: [
      { path: '', redirectTo: 'admin-dashboard', pathMatch: 'full' },
      { path: 'nfts', component: NftComponent },
      { path: 'user', component: UserComponent },
      { path: 'devices', component: DeviceComponent },
      { path: 'user-devices', component: UserDeviceComponent },
      { path: 'subscriptions', component: SubscriptionComponent },
      { path: 'models', component: CompanyModelComponent },
      { path: 'admin-dashboard', component: AdminDashboardComponent },
      { path: '**', redirectTo: 'errors/404' },
    ],
  },
];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule],
})
export class DashboardRoutingModule { }
