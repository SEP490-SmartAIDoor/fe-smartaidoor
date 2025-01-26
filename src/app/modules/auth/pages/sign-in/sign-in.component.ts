import { Component, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { AuthService } from 'src/app/core/services/auth.service';
import { ExternalAuthRequest } from 'src/app/modules/uikit/pages/table/model/requests/external-auth-request';
import { ExternalAuthResponse } from 'src/app/modules/uikit/pages/table/model/responses/external-auth-response';
import { environment } from 'src/environments/environment';

declare let google: any;

@Component({
  selector: 'app-sign-in',
  templateUrl: './sign-in.component.html',
  styleUrls: ['./sign-in.component.scss'],
})
export class SignInComponent implements OnInit {
  form!: FormGroup;
  submitted = false;
  passwordTextType!: boolean;
  newPassword: string = '';
  userEmail: string = '';
  showPasswordDialog: boolean = false;
  showSuccessNotification = false;
  open: boolean = false;

  constructor(
    private readonly _formBuilder: FormBuilder,
    private readonly _router: Router,
    private readonly authService: AuthService,
  ) {}

  ngOnInit(): void {
    this.form = this._formBuilder.group({
      email: ['', [Validators.required, Validators.email]],
      password: ['', Validators.required],
      newPassword: [''],
    });

    this.initGoogleLogin();
  }

  get f(): any {
    return this.form.controls;
  }

  togglePasswordTextType(): void {
    this.passwordTextType = !this.passwordTextType;
  }

  onSubmit(): void {
    this.submitted = true;
    // stop here if form is invalid
    if (this.form.invalid) {
      return;
    }

    // Handle your local authentication logic here
    this._router.navigate(['/']);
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
        console.log('Google login response:', response);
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
            this._router.navigate(['/dashboard']);
          }
        } else {
          console.error('Login Failed:', response.errorMessage);
        }
      },
      (error: any) => {
        console.error('Error during Google login:', error);
      }
    );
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
          this._router.navigate(['/dashboard']);
        }, 3000);
      },
      (error) => {
        console.error('Failed to set password:', error);
      }
    );
  }
  openPasswordDialog(): void {
    this.open = true;
  }

  closePasswordDialog(): void {
    this.open = false;
  }
}
