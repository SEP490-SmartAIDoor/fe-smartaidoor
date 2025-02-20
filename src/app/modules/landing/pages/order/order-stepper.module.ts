import { NgModule } from '@angular/core';
import { AsyncPipe, CommonModule, NgForOf } from '@angular/common';
import { OrderStepperComponent } from './order-stepper.component';
import { SelectSubscriptionComponent } from './components/select-subscription/select-subscription.component';
import { SelectCompanyComponent } from './components/select-company/select-company.component';
import { ConfirmOrderComponent } from './components/confirm-order/confirm-order.component';
import { PaymentComponent } from './components/payment/payment.component';
import { SelectOrganizationComponent } from './components/select-organization/select-organization.component';
import { OrderStepperRoutingModule } from './order-stepper-routing.module';
import { PaymentCallbackComponent } from './components/payment-callback/payment-callback.component';
import { RouterLink, RouterOutlet } from '@angular/router';
import { TuiButton, TuiIcon, TuiLink } from '@taiga-ui/core';
import { FormsModule, ReactiveFormsModule } from '@angular/forms';
import {
  Activity,
  Brain,
  Building,
  Calendar,
  CheckCircle,
  Headphones,
  LucideAngularModule,
  ScanFace,
} from 'lucide-angular';
import { PricingComponent } from '../pricing/pricing.component';
import { OrderInfoComponent } from './components/order-info/order-info.component';
import { OrderConfirmationDialogComponent } from './components/confirmation-dialog/confirmation-dialog.component';

@NgModule({
  declarations: [
    OrderStepperComponent,
    SelectSubscriptionComponent,
    SelectOrganizationComponent,
    SelectCompanyComponent,
    ConfirmOrderComponent,
    PaymentComponent,
    PaymentCallbackComponent,
    PricingComponent,
    OrderInfoComponent,
    OrderConfirmationDialogComponent
  ],
  imports: [
    CommonModule,
    OrderStepperRoutingModule,
    CommonModule,
    RouterOutlet,
    RouterLink,
    TuiButton,
    TuiLink,
    AsyncPipe,
    NgForOf,
    ReactiveFormsModule,
    CommonModule,
    FormsModule,
    TuiIcon,
    LucideAngularModule.pick({ ScanFace, Brain, Activity, Building, Calendar, Headphones, CheckCircle }),
  ],
  exports: [
    OrderStepperComponent,
    SelectSubscriptionComponent,
    SelectOrganizationComponent,
    SelectCompanyComponent,
    ConfirmOrderComponent,
    PaymentComponent,
    OrderInfoComponent,
  ],
})
export class OrderStepperModule {}
