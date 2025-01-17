import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { BrowserAnimationsModule } from '@angular/platform-browser/animations';
import { HomeComponent } from './pages/home/home.component';
import { LandingComponent } from './landing.component';
import { RouterLink, RouterOutlet } from '@angular/router';
import { TuiButton, TuiLink } from '@taiga-ui/core';
import { LandingRoutingModule } from './landing-routing.module';

@NgModule({
  declarations: [HomeComponent, LandingComponent],
  imports: [
    CommonModule,
    RouterOutlet,
    RouterLink,
    TuiButton,
    TuiLink,
    LandingRoutingModule,
  ]
})
export class LandingModule {}
