import { ChangeDetectorRef, Component, HostListener, OnInit } from '@angular/core';
import { AbstractControl, FormBuilder, FormGroup, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { NgClass, NgIf } from '@angular/common';
import { AngularSvgIconModule } from 'angular-svg-icon';
import { ButtonComponent } from '../../../../shared/components/button/button.component';
import { AuthenticationService } from 'src/app/core/services/authentication.service';
import { finalize } from 'rxjs/operators';
import { toast } from 'ngx-sonner';
import { ExternalAuthRequest } from 'src/app/modules/uikit/pages/table/model/requests/external-auth-request';
import { ExternalAuthResponse } from 'src/app/modules/uikit/pages/table/model/responses/external-auth-response';
import { environment } from 'src/environments/environment';
import { SetPasswordRequest } from 'src/app/modules/uikit/pages/table/model/requests/set-password-request';
import { forkJoin, timer } from 'rxjs';

declare let google: any;

@Component({
  selector: 'app-sign-in',
  templateUrl: './sign-in.component.html',
  styleUrls: ['./sign-in.component.scss'],
  standalone: true,
  imports: [FormsModule, ReactiveFormsModule, RouterLink, AngularSvgIconModule, NgClass, NgIf, ButtonComponent],
})
export class SignInComponent implements OnInit {
  form!: FormGroup;
  setPasswordForm!: FormGroup;
  submitted = false;
  passwordTextType!: boolean;
  newPassword: string = '';
  userEmail: string = '';
  loading = false;
  googleLoading = false;
  showPasswordDialog: boolean = false;
  open: boolean = false;
  errorMessage: string = '';
  returnUrl: string = '/';
  forgotPasswordLoading = false;

  constructor(
    private readonly _formBuilder: FormBuilder,
    private readonly _router: Router,
    private readonly _route: ActivatedRoute,
    private readonly _authService: AuthenticationService,
    private readonly _cdr: ChangeDetectorRef,
  ) {}

  // In the SignInComponent class, add this method:
  @HostListener('document:keydown.enter', ['$event'])
  handleEnterKey(event: KeyboardEvent): void {
    // Check if we're in the sign-in form context and not in password dialog
    if (!this.open && this.form && !this.loading) {
      // Prevent the default action to avoid form submission on other pages
      event.preventDefault();
      // Call the submission method directly
      this.onSubmit();
    }
  }

  ngOnInit(): void {
    // Check if user is already authenticated
    if (this._authService.isAuthenticated) {
      const userRole = this._authService.getRoleFromToken();
      void this.handleRedirection(userRole);
      return;
    }

    this.returnUrl = this._route.snapshot.queryParams['returnUrl'] || '/';
    this.form = this._formBuilder.group({
      email: [
        '',
        [Validators.required, Validators.email, Validators.pattern('^[a-z0-9._%+-]+@[a-z0-9.-]+\\.[a-z]{2,4}$')],
      ],
      password: ['', [Validators.required, Validators.minLength(8)]],
    });
    this.setPasswordForm = this._formBuilder.group(
      {
        newPassword: ['', [Validators.required, Validators.minLength(6)]],
        confirmPassword: ['', [Validators.required]],
        phoneNumber: ['', [Validators.required, Validators.pattern('^0[0-9]{9}$')]],
      },
      {
        validators: this.passwordMatchValidator,
      },
    );
    this.initGoogleLogin();
  }

  passwordMatchValidator(form: FormGroup): { [key: string]: boolean } | null {
    const newPassword = form.get('newPassword')?.value;
    const confirmPassword = form.get('confirmPassword')?.value;
    return newPassword === confirmPassword ? null : { passwordMismatch: true };
  }

  get f(): { [key: string]: AbstractControl } {
    return this.form.controls;
  }

  get sf(): { [key: string]: AbstractControl } {
    return this.setPasswordForm.controls;
  }

  togglePasswordTextType(): void {
    this.passwordTextType = !this.passwordTextType;
  }

  onSubmit(): void {
    this.submitted = true;
    this.errorMessage = '';

    if (this.form.invalid || this.loading) {
      this.errorMessage = 'Đăng nhập không hợp lệ';
      toast.success(this.errorMessage);
      return;
    }

    const { email, password } = this.form.value;
    this.loading = true;

    this._authService
      .login(email, password)
      .pipe(
        finalize(() => {
          this.loading = false;
        }),
      )
      .subscribe({
        next: (response) => {
          if (response.isSucceed) {
            toast.success('Đăng nhập thành công');
            const userRole = this._authService.getRoleFromToken();
            void this.handleRedirection(userRole);
          } else {
            let errorMessage: string;

            switch (response.message) {
              case 'Invalid credentials, please check your email or password!':
                errorMessage = 'Email hoặc mật khẩu không chính xác';
                break;
              case 'Account does not exist. Please register an account!':
                errorMessage = 'Tài khoản không tồn tại trong hệ thống. Vui lòng đăng ký tài khoản';
                break;
              case 'Account not verified!':
                errorMessage = 'Tài khoản chưa được xác thực';
                break;
              default:
                errorMessage = 'Đăng nhập thất bại';
            }

            toast.error(errorMessage);
            this.errorMessage = errorMessage;
          }
        },
        error: (error: Error) => {
          console.error('Login error:', error);
          toast.error('Đã có lỗi xảy ra, vui lòng thử lại sau');
          this.errorMessage = 'Đã có lỗi xảy ra, vui lòng thử lại sau';
        },
      });
  }

  private handleRedirection(userRole: string | null | undefined): void {
    const role = userRole?.toUpperCase();
    switch (role) {
      case 'ADMIN':
        console.log('Navigating to dashboard');
        void this._router.navigate(['/dashboard']);
        break;
      case 'TECHNICALSTAFF':
        console.log('Navigating to technical');
        void this._router.navigate(['/technical']);
        break;
      case 'MANAGER':
        console.log('Navigating to manager');
        void this._router.navigate(['/manager']);
        break;
      default:
        console.log('Navigating to home');
        void this._router.navigate(['/']);
        break;
    }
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

    google.accounts.id.renderButton(document.getElementById('google-login-btn'), { theme: 'outline', size: 'large' });

    google.accounts.id.prompt();
  }

  handleGoogleLogin(idToken: string): void {
    const authRequest: ExternalAuthRequest = {
      provider: 'Google',
      idToken: idToken,
    };
    this.googleLoading = true;

    forkJoin([this._authService.googleLogin(authRequest), timer(2000)])
      .pipe(
        finalize(() => {
          this.googleLoading = false;
        }),
      )
      .subscribe({
        next: ([response]: [ExternalAuthResponse, number]) => {
          if (response.isSucceed) {
            if (response.requiresPasswordSetup === true) {
              toast.success('Đăng nhập Google thành công, vui lòng đặt mật khẩu cho tài khoản của bạn');
              this.newPassword = '';
              this.userEmail = response.email || '';
              if (response.token) {
                localStorage.setItem('tempToken', response.token);
              }
              this.openPasswordDialog();
              this._cdr.detectChanges();
            } else {
              toast.success('Đăng nhập Google thành công, chào mừng bạn quay trở lại');
              const role = this._authService.getRoleFromToken();
              this.handleRedirection(role);
              this._cdr.detectChanges();
            }
          } else {
            toast.error(response.errorMessage || 'Đăng nhập Google thất bại');
          }
        },
        error: (error: any) => {
          toast.error('Lỗi trong quá trình đăng nhập Google. Vui lòng thử lại.');
          console.error('Error during Google login:', error);
          this._cdr.detectChanges();
        },
      });
  }

  setPassword(): void {
    this.submitted = true;
    this.errorMessage = '';
    if (this.setPasswordForm.invalid || this.loading) {
      this.errorMessage = 'Đặt mật khẩu không hợp lệ! Vui lòng thử lại.';
      toast.error(this.errorMessage);
      return;
    }
    const newPassword = this.setPasswordForm.value.newPassword;
    const email = this.userEmail;
    const phoneNumber = this.setPasswordForm.value.phoneNumber;

    const authRequest: SetPasswordRequest = {
      newPassword: newPassword,
      email: email,
      phoneNumber: phoneNumber,
    };
    this.loading = true;
    this._authService.setPassword(authRequest).subscribe({
      next: () => {
        toast.success('Đặt mật khẩu thành công!');
        this.closePasswordDialog();
        // User is now authenticated with the new password
        setTimeout(() => {
          this.loading = false;
          const role = this._authService.getRoleFromToken();
          this.handleRedirection(role);
        }, 1500);
      },
      error: (error): void => {
        this.loading = false;
        toast.error('Đặt mật khẩu thất bại. Vui lòng thử lại.');
        console.error('Failed to set password:', error);
      },
    });
  }

  openPasswordDialog(): void {
    this.open = true;
  }

  closePasswordDialog(): void {
    this.open = false;
    this.setPasswordForm.reset();
    this.submitted = false;
  }

  forgotPassword(event: Event): void {
    event.preventDefault();
    if (this.forgotPasswordLoading) return;

    this.forgotPasswordLoading = true;

    setTimeout(() => {
      this.forgotPasswordLoading = false;
      void this._router.navigate(['/auth/forgot-password']);
    }, 1000);
  }
}
