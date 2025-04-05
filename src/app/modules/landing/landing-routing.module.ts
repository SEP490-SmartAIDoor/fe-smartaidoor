import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { LandingComponent } from './landing.component';
import { HomeComponent } from './pages/home/home.component';
import { PricingComponent } from './pages/pricing/pricing.component';
import { PaymentCallbackComponent } from './pages/order/components/payment-callback/payment-callback.component';
import { SoftwareComponent } from './pages/software/software.component';
import { LandingDeviceComponent } from './pages/landing-device/landing-device.component';
import { ContactFormComponent } from './pages/contact/contact-form.component';
import { ProfileComponent } from './pages/profile/profile.component';
import { PaymentComponent } from './pages/order/components/payment/payment.component';

const routes: Routes = [
  {
    path: '',
    component: LandingComponent,
    children: [
      { path: '', redirectTo: 'home', pathMatch: 'full' },
      { path: 'home', component: HomeComponent },
      { path: 'pricing', component: PricingComponent },
      { path: 'lading-device', component: LandingDeviceComponent },
      { path: 'software', component: SoftwareComponent },
      { path: 'contact', component: ContactFormComponent },
      { path: 'profile', component: ProfileComponent },
      { path: 'payment-callback', component: PaymentCallbackComponent },
      { path: 'payment/:orderId', component: PaymentComponent },
      {
        path: 'order',
        loadChildren: () => import('./pages/order/order-stepper.module').then((m) => m.OrderStepperModule),
      },
      { path: '**', redirectTo: 'errors/404' },
    ],
  },
];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule],
})
export class LandingRoutingModule {}
