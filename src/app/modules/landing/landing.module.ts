import { CUSTOM_ELEMENTS_SCHEMA, NgModule } from '@angular/core';
import { AsyncPipe, CommonModule, NgClass, NgForOf } from '@angular/common';
import { HomeComponent } from './pages/home/home.component';
import { LandingComponent } from './landing.component';
import { RouterLink, RouterOutlet } from '@angular/router';
import { TuiButton, TuiIcon, TuiLink } from '@taiga-ui/core';
import { LandingRoutingModule } from './landing-routing.module';
import { HomeFooterComponent } from './components/home-footer/home-footer.component';
import { HomeHeaderComponent } from './components/home-header/home-header.component';
import { TypewriterDirective } from './directive/typewriter.directive';
import { HomeHeroComponent } from './components/home-hero/home-hero.component';
import { SubscriptionService } from 'src/app/core/services/subscription.service';
import { provideHttpClient } from '@angular/common/http';
import { HomeSolutionsComponent } from './components/home-solutions/home-solutions.component';
import {
  Activity,
  Brain,
  Building,
  Building2,
  Calendar,
  CheckCircle,
  CreditCard,
  DoorOpen,
  Headphones,
  LucideAngularModule,
  ScanFace,
} from 'lucide-angular';
import { HomeAboutUsComponent } from './components/home-about-us/home-about-us.component';
import { FormsModule, ReactiveFormsModule } from '@angular/forms';
import { AngularSvgIconModule } from 'angular-svg-icon';
import { ClickOutsideDirective } from 'src/app/shared/directives/click-outside.directive';
import { NotificationModalComponent } from './pages/notification-modal/notification-modal.component';
import { SoftwareComponent } from './pages/software/software.component';
import { SwiperModule } from 'swiper/angular';
import { LandingDeviceComponent } from './pages/landing-device/landing-device.component';
import { CounterDirective } from '../dashboard/pages/admin-dashboard/counter.directive';
import { ImageLoaderDirective } from 'src/app/modules/landing/pages/landing-device/image-loader.directive';
import { ContactFormComponent } from './pages/contact/contact-form.component';
import { ProfileComponent } from './pages/profile/profile.component';
import { ChatboxComponent } from './pages/chatbox/chatbox.component';
import { FlatpickrDirective, provideFlatpickrDefaults } from 'angularx-flatpickr';
import { Vietnamese } from 'flatpickr/dist/l10n/vn';
@NgModule({
  declarations: [
    HomeComponent,
    LandingComponent,
    HomeFooterComponent,
    HomeHeaderComponent,
    TypewriterDirective,
    HomeHeroComponent,
    HomeSolutionsComponent,
    HomeAboutUsComponent,
    NotificationModalComponent,
    SoftwareComponent,
    LandingDeviceComponent,
    ContactFormComponent,
    ProfileComponent,
    ChatboxComponent,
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
    AngularSvgIconModule.forRoot(),
    NgClass,
    ClickOutsideDirective,
    SwiperModule,
    CounterDirective,
    ImageLoaderDirective,
    LucideAngularModule.pick({
      ScanFace,
      Brain,
      Activity,
      Building,
      Calendar,
      Headphones,
      CheckCircle,
      DoorOpen,
      Building2,
      CreditCard,
    }),
    FlatpickrDirective,
  ],
  providers: [
    SubscriptionService,
    provideHttpClient(),
    provideFlatpickrDefaults({
      dateFormat: 'Y-m-d',
      altInput: true,
      altFormat: 'd/m/Y',
      convertModelValue: true,
      locale: Vietnamese,
    }),
  ],
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  exports: [],
})
export class LandingModule {}
