import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { OrderStepperComponent } from './order-stepper.component';
import { SelectSubscriptionComponent } from './components/select-subscription/select-subscription.component';
import { SelectOrganizationComponent } from './components/select-organization/select-organization.component';
import { SelectCompanyComponent } from './components/select-company/select-company.component';
import { ConfirmOrderComponent } from './components/confirm-order/confirm-order.component';
import { PaymentComponent } from './components/payment/payment.component';
import { OrderInfoComponent } from './components/order-info/order-info.component';

const routes: Routes = [
  {
    path: '',
    component: OrderStepperComponent,
    children: [
      { path: '', redirectTo: 'select-subscription', pathMatch: 'full' },
      { path: 'select-subscription', component: SelectSubscriptionComponent },
      { path: 'select-organization', component: SelectOrganizationComponent },
      { path: 'select-company', component: SelectCompanyComponent },
      { path: 'confirm', component: ConfirmOrderComponent },
      { path: 'payment', component: PaymentComponent },
      { path: 'order-info', component: OrderInfoComponent },
    ],
  },
];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule],
})
export class OrderStepperRoutingModule {}
