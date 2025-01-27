import { Component, OnInit } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { ExternalAuthRequest } from 'src/app/modules/uikit/pages/table/model/requests/external-auth-request';
import { ExternalAuthResponse } from 'src/app/modules/uikit/pages/table/model/responses/external-auth-response';
import { AuthService } from 'src/app/core/services/auth.service';
import { environment } from 'src/environments/environment';
import { FormBuilder, FormGroup, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { toast } from 'ngx-sonner';
import { AuthenticationService } from 'src/app/core/services/authentication.service';
import { NgClass, NgIf } from '@angular/common';
import { AngularSvgIconModule } from 'angular-svg-icon';
import { ButtonComponent } from 'src/app/shared/components/button/button.component';

declare let google: any;

@Component({
  selector: 'app-sign-up',
  templateUrl: './sign-up.component.html',
  styleUrls: ['./sign-up.component.scss'],
  standalone: true,
  imports: [FormsModule, ReactiveFormsModule, RouterLink, AngularSvgIconModule, NgClass, NgIf, ButtonComponent],
})
export class SignUpComponent implements OnInit {
  form!: FormGroup;
  newPassword: string = '';
  userEmail: string = '';
  open: boolean = false;

  constructor(
    private readonly _formBuilder: FormBuilder,
    private readonly router: Router,
    private readonly authService: AuthService,
    private readonly _authService: AuthenticationService
  ) {}

  ngOnInit(): void {
    this.form = this._formBuilder.group({
      newPassword: ['', [Validators.required, Validators.minLength(8)]],
    });
    this.initGoogleLogin();
  }

  googleLogin(event: Event): void {
    event.preventDefault();
    this.initGoogleLogin();
  }

  initGoogleLogin(): void {
    google.accounts.id.initialize({
      client_id: environment.googleClientId,
      callback: (response: any) => {
        this.handleGoogleLogin(response.credential);
      },
    });

    google.accounts.id.renderButton(
      document.getElementById('google-login-btn'),
      { theme: 'outline', size: 'large' }
    );

    google.accounts.id.prompt();
  }

  handleGoogleLogin(idToken: string): void {
    const authRequest: ExternalAuthRequest = {
      provider: 'Google',
      idToken: idToken,
    };

    this.authService.googleLogin(authRequest).subscribe(
      (response: ExternalAuthResponse) => {
        console.log('Google login response (SignUp):', response);
        if (response.isSucceed) {
          if (response.requiresPasswordSetup === true) {
            this.newPassword = '';
            this.userEmail = response.email || '';
            if(response.token) {
              localStorage.setItem('tempToken', response.token);
            }
            this.openPasswordDialog();
          } else {
            localStorage.setItem('token', response.token || '');
            localStorage.setItem('role', response.role || '');
            toast.success('Google login successful!');
            const role = this._authService.getRoleFromToken();
            this.handleRedirection(role);
          }
        } else {
          toast.error(response.errorMessage || 'Google login failed');
        }
      },
      (error: any) => {
        toast.error('Error during Google login. Please try again.');
        console.error('Error during Google login (SignUp):', error);
      }
    );
  }

  openPasswordDialog(): void {
    this.open = true;
  }

  closePasswordDialog(): void {
    this.open = false;
  }

  setPassword(): void {
    const passwordFromForm = this.form.value.newPassword;
    const authRequest = {
      newPassword: passwordFromForm,
      email: this.userEmail,
    };

    this.authService.setPassword(authRequest).subscribe(
      () => {
        toast.success('Password set successfully!');
        this.closePasswordDialog();
        setTimeout(() => {
          const role = this._authService.getRoleFromToken();
          this.handleRedirection(role);
        }, 3000);
      },
      (error) => {
        toast.error('Failed to set password. Please try again.');
        console.error('Failed to set password:', error);
      }
    );
  }

  private handleRedirection(userRole: string | null | undefined): void {
    const role = userRole?.toUpperCase();
    switch (role) {
      case 'ADMIN':
        console.log('Navigating to dashboard');
        void this.router.navigate(['/dashboard']);
        break;
      case 'TECHNICALSTAFF':
        console.log('Navigating to technical');
        void this.router.navigate(['/technical']);
        break;
      case 'MANAGER':
        console.log('Navigating to manager');
        void this.router.navigate(['/manager']);
        break;
      default:
        console.log('Navigating to home');
        void this.router.navigate(['/']);
        break;
    }
  }
}
