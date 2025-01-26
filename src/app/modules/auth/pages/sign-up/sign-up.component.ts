import { Component, OnInit } from '@angular/core';
import { Router } from '@angular/router';
import { ExternalAuthRequest } from 'src/app/modules/uikit/pages/table/model/requests/external-auth-request';
import { ExternalAuthResponse } from 'src/app/modules/uikit/pages/table/model/responses/external-auth-response';
import { AuthService } from 'src/app/core/services/auth.service';
import { environment } from 'src/environments/environment';
import { FormBuilder, FormGroup } from '@angular/forms';

declare let google: any;

@Component({
  selector: 'app-sign-up',
  templateUrl: './sign-up.component.html',
  styleUrls: ['./sign-up.component.scss'],
  //standalone: true,
})
export class SignUpComponent implements OnInit {
  form!: FormGroup;
  newPassword: string = '';
  userEmail: string = '';
  open: boolean = false;
  showSuccessNotification = false;

  constructor(
    private readonly _formBuilder: FormBuilder,
    private readonly router: Router,
    private readonly authService: AuthService
  ) {}

  ngOnInit(): void {
    this.form = this._formBuilder.group({
      newPassword: [''],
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
          // Nếu là user Google mới => cần set password
          if (response.requiresPasswordSetup === true) {
            this.newPassword = '';
            this.userEmail = response.email || '';
            if(response.token) {
              localStorage.setItem('tempToken', response.token);
            }
            this.openPasswordDialog();
          } else {
            // Nếu đã có tài khoản thì lưu token, role => chuyển dashboard
            localStorage.setItem('token', response.token || '');
            localStorage.setItem('role', response.role || '');
            this.router.navigate(['/dashboard']);
          }
        } else {
          console.error('Login Failed:', response.errorMessage);
        }
      },
      (error: any) => {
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
        this.showSuccessNotification = true;
        this.closePasswordDialog();
        localStorage.removeItem('tempToken');
        setTimeout(() => {
          this.showSuccessNotification = false;
          this.router.navigate(['/dashboard']);
        }, 3000);
      },
      (error) => {
        console.error('Failed to set password:', error);
      }
    );
  }
}
