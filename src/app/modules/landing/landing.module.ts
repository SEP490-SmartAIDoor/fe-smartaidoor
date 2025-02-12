import { NgModule } from '@angular/core';
import { AsyncPipe, CommonModule, NgForOf } from '@angular/common';
import { HomeComponent } from './pages/home/home.component';
import { LandingComponent } from './landing.component';
import { RouterLink, RouterOutlet } from '@angular/router';
import { TuiButton, TuiIcon, TuiLink } from '@taiga-ui/core';
import { LandingRoutingModule } from './landing-routing.module';
import { HomeFooterComponent } from './components/home-footer/home-footer.component';
import { HomeHeaderComponent } from './components/home-header/home-header.component';
import { PricingComponent } from './pages/pricing/pricing.component';
import { TypewriterDirective } from './directive/typewriter.directive';
import { HomeHeroComponent } from './components/home-hero/home-hero.component';
import { SubscriptionService } from 'src/app/core/services/subscription.service';
import { provideHttpClient } from '@angular/common/http';
import { HomeSolutionsComponent } from './components/home-solutions/home-solutions.component';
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
import { HomeAboutUsComponent } from './components/home-about-us/home-about-us.component';
import { FormsModule, ReactiveFormsModule } from '@angular/forms';
import { OrderComponent } from './pages/order/order.component';
import { PaymentComponent } from './pages/payment/payment.component';
import { PaymentCallbackComponent } from './pages/payment-callback/payment-callback.component';
@NgModule({
  declarations: [
    HomeComponent,
    LandingComponent,
    HomeFooterComponent,
    HomeHeaderComponent,
    PricingComponent,
    TypewriterDirective,
    HomeHeroComponent,
    HomeSolutionsComponent,
    HomeAboutUsComponent,
    OrderComponent,
    PaymentComponent,
    PaymentCallbackComponent,
  ],
  imports: [
    CommonModule,
    RouterOutlet,
    RouterLink,
    TuiButton,
    TuiLink,
    LandingRoutingModule,
    AsyncPipe,
    NgForOf,
    ReactiveFormsModule,
    CommonModule,
    FormsModule,
    TuiIcon,
    LucideAngularModule.pick({ ScanFace, Brain, Activity, Building, Calendar, Headphones, CheckCircle }),
  ],
  providers: [SubscriptionService, provideHttpClient()],
})
export class LandingModule {}
