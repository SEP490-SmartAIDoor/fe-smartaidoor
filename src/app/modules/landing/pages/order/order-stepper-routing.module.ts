import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { OrderStepperComponent } from './order-stepper.component';
import { SelectSubscriptionComponent } from './components/select-subscription/select-subscription.component';
import { PaymentComponent } from './components/payment/payment.component';
import { OrderInfoComponent } from './components/order-info/order-info.component';

const routes: Routes = [
  {
    path: '',
    component: OrderStepperComponent,
    children: [
      { path: '', redirectTo: 'subscription', pathMatch: 'full' },
      { path: 'subscription', component: SelectSubscriptionComponent },
      { path: 'subscription/:subscriptionId', component: SelectSubscriptionComponent },
      { path: 'payment', component: PaymentComponent },
      { path: 'payment/:orderId', component: PaymentComponent },
      { path: 'order-info', component: OrderInfoComponent },
    ],
  },
];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule],
})
export class OrderStepperRoutingModule {}
