import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { DashboardComponent } from './dashboard.component';
import { NftComponent } from './pages/nft/nft.component';
import { UserComponent } from './pages/user/user.component';
import { SubscriptionComponent } from './pages/subscription/subscription.component';
import { DeviceComponent } from './pages/device/device.component';
import { CompanyModelComponent } from './pages/company-models/company-models.component';

const routes: Routes = [
  {
    path: '',
    component: DashboardComponent,
    data: { role: 'ADMIN' },
    children: [
      { path: '', redirectTo: 'nfts', pathMatch: 'full' },
      { path: 'nfts', component: NftComponent },
      { path: 'user', component: UserComponent },
      { path: 'devices', component: DeviceComponent },
      { path: 'subscriptions', component: SubscriptionComponent },
      { path: 'models', component: CompanyModelComponent },
      { path: '**', redirectTo: 'errors/404' },
    ],
  },
];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule],
})
export class DashboardRoutingModule {}
