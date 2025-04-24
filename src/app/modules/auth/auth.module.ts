import { NgModule } from '@angular/core';
import { provideHttpClient, withInterceptorsFromDi } from '@angular/common/http';
import { AuthComponent } from './auth.component';
import { SignInComponent } from './pages/sign-in/sign-in.component';
import { ForgotPasswordComponent } from './pages/forgot-password/forgot-password.component';
import { NewPasswordComponent } from './pages/new-password/new-password.component';
import { CommonModule } from '@angular/common';
import { FormsModule, ReactiveFormsModule } from '@angular/forms';
import { AngularSvgIconModule } from 'angular-svg-icon';
import { ButtonComponent } from 'src/app/shared/components/button/button.component';
import { AuthRoutingModule } from './auth-routing.module';
import { TwoStepsComponent } from './pages/two-steps/two-steps.component';
import { RouterLink } from '@angular/router';
import { FlatpickrDirective } from 'angularx-flatpickr';

@NgModule({
  declarations: [TwoStepsComponent],
  imports: [
    CommonModule,
    FormsModule,
    ReactiveFormsModule,
    AuthRoutingModule,
    AngularSvgIconModule.forRoot(),
    AuthComponent,
    SignInComponent,
    ForgotPasswordComponent,
    NewPasswordComponent,
    ButtonComponent,
    RouterLink
  ],
  providers: [provideHttpClient(withInterceptorsFromDi()), FlatpickrDirective],
})
export class AuthModule {}
