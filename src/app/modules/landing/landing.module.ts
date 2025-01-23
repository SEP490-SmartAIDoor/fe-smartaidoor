import { NgModule } from '@angular/core';
import { AsyncPipe, CommonModule, NgForOf } from '@angular/common';
import { HomeComponent } from './pages/home/home.component';
import { LandingComponent } from './landing.component';
import { RouterLink, RouterOutlet } from '@angular/router';
import { TuiButton, TuiLink } from '@taiga-ui/core';
import { LandingRoutingModule } from './landing-routing.module';
import { HomeFooterComponent } from './components/home-footer/home-footer.component';
import { HomeHeaderComponent } from './components/home-header/home-header.component';
import { PricingComponent } from './pages/pricing/pricing.component';
import { TypewriterDirective } from './directive/typewriter.directive';
import { HomeHeroComponent } from './components/home-hero/home-hero.component';
import { SubscriptionService } from 'src/app/core/services/subscription.service';
import { provideHttpClient } from '@angular/common/http';

@NgModule({
  declarations: [HomeComponent, LandingComponent, HomeFooterComponent, HomeHeaderComponent, PricingComponent, TypewriterDirective, HomeHeroComponent],
  imports: [CommonModule, RouterOutlet, RouterLink, TuiButton, TuiLink, LandingRoutingModule, AsyncPipe, NgForOf],
  providers: [SubscriptionService, provideHttpClient()]
})
export class LandingModule {}
