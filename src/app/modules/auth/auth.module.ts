import { NgModule } from '@angular/core';
import { provideHttpClient, withInterceptorsFromDi } from '@angular/common/http';
import { AngularSvgIconModule } from 'angular-svg-icon';
import { AuthRoutingModule } from './auth-routing.module';
import { CommonModule } from '@angular/common';
import { FormsModule, ReactiveFormsModule } from '@angular/forms';
import { AngularSvgIconModule } from 'angular-svg-icon';

import { AuthRoutingModule } from './auth-routing.module';
import { AuthComponent } from './auth.component';
import { SignInComponent } from './pages/sign-in/sign-in.component';
import { SignUpComponent } from './pages/sign-up/sign-up.component';
import { ForgotPasswordComponent } from './pages/forgot-password/forgot-password.component';
import { NewPasswordComponent } from './pages/new-password/new-password.component';
import { ButtonComponent } from 'src/app/shared/components/button/button.component';
import { TwoStepsComponent } from './pages/two-steps/two-steps.component';
import { ButtonComponent } from 'src/app/shared/components/button/button.component';

@NgModule({
  declarations: [SignUpComponent, TwoStepsComponent],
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
  ],
})
    ButtonComponent
  ],
  providers: [provideHttpClient(withInterceptorsFromDi())] })
export class AuthModule {}
