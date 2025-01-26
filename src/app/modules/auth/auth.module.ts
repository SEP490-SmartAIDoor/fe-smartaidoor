import { NgModule } from '@angular/core';
import { provideHttpClient, withInterceptorsFromDi } from '@angular/common/http';
import { AngularSvgIconModule } from 'angular-svg-icon';
import { AuthRoutingModule } from './auth-routing.module';
import { CommonModule } from '@angular/common';
import { FormsModule, ReactiveFormsModule } from '@angular/forms';
import { SignInComponent } from './pages/sign-in/sign-in.component';
import { CommonModule } from '@angular/common';
import { FormsModule, ReactiveFormsModule } from '@angular/forms';
import { ButtonComponent } from 'src/app/shared/components/button/button.component';
import { SignUpComponent } from './pages/sign-up/sign-up.component';

@NgModule({
  imports: [
    CommonModule,
    FormsModule,
    ReactiveFormsModule,
    AuthRoutingModule,
    AngularSvgIconModule.forRoot(),
  ]
})
@NgModule({
    imports: [AuthRoutingModule, AngularSvgIconModule.forRoot(), CommonModule, ReactiveFormsModule, ButtonComponent, FormsModule],
    declarations: [SignInComponent, SignUpComponent],
    providers: [provideHttpClient(withInterceptorsFromDi())] })
export class AuthModule {}
