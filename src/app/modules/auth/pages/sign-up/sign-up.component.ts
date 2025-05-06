import { ChangeDetectorRef, Component, HostListener, OnInit } from '@angular/core';
import { AbstractControl, FormBuilder, FormGroup, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AuthenticationService } from 'src/app/core/services/authentication.service';
import { toast } from 'ngx-sonner';
import { ExternalAuthRequest } from 'src/app/modules/uikit/pages/table/model/requests/external-auth-request';
import { ExternalAuthResponse } from 'src/app/modules/uikit/pages/table/model/responses/external-auth-response';
import { environment } from 'src/environments/environment';
import { NgClass, NgIf } from '@angular/common';
import { AngularSvgIconModule } from 'angular-svg-icon';
import { ButtonComponent } from 'src/app/shared/components/button/button.component';
import { SetPasswordRequest } from 'src/app/modules/uikit/pages/table/model/requests/set-password-request';
import { FlatpickrDirective, provideFlatpickrDefaults } from 'angularx-flatpickr';
import { Vietnamese } from 'flatpickr/dist/l10n/vn.js';

declare let google: any;

@Component({
  selector: 'app-sign-up',
  templateUrl: './sign-up.component.html',
  styleUrls: ['./sign-up.component.scss'],
  standalone: true,
  imports: [
    FormsModule,
    ReactiveFormsModule,
    RouterLink,
    AngularSvgIconModule,
    NgClass,
    NgIf,
    ButtonComponent,
    FlatpickrDirective,
  ],
  providers: [
    provideFlatpickrDefaults({
      dateFormat: 'Y-m-d',
      altInput: true,
      altFormat: 'd/m/Y',
      convertModelValue: true,
      locale: Vietnamese,
    }),
  ],
})
export class SignUpComponent implements OnInit {
  form!: FormGroup;
  submitted = false;
  step = 1;
  loading = false;
  showPassword = false;
  confirmPasswordTextType = false;
  setPasswordForm!: FormGroup;
  newPassword: string = '';
  userEmail: string = '';
  open: boolean = false;
  errorMessage: string = '';
  passwordStrength: number = 0;

  constructor(
    private fb: FormBuilder,
    private readonly _formBuilder: FormBuilder,
    private readonly router: Router,
    private readonly authService: AuthenticationService,
    private readonly _cdr: ChangeDetectorRef,
  ) {}

  ngOnInit(): void {
    if (this.authService.currentUserValue) {
      void this.router.navigate(['/']);
      return;
    }
    this.form = this.fb.group({
      email: ['', [Validators.required, Validators.email]],
      password: ['', [Validators.required]],
      confirmPassword: ['', [Validators.required]],
      acceptTerm: [false, Validators.requiredTrue],
      personName: ['', [Validators.required]],
      phoneNumber: ['', [Validators.required, Validators.pattern(/^0[0-9]{9}$/)]],
      address: ['', [Validators.required]],
      gender: ['', [Validators.required]],
      dateOfBirth: ['', [Validators.required]],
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

  onPasswordInput(event: Event): void {
    const target = event.target as HTMLInputElement;
    this.passwordStrength = this.calculatePasswordStrength(target.value);
  }

  calculatePasswordStrength(password: string): number {
    if (!password) {
      return 0;
    }

    let strength = 0;
    if (password.length >= 8) {
      if (/[a-z]/.test(password)) strength++;
      if (/[A-Z]/.test(password)) strength++;
      if (/\d/.test(password)) strength++;
      if (/[\W_]/.test(password)) strength++;
    }
    return strength;
  }

  passwordMatchValidator(form: FormGroup): { [key: string]: boolean } | null {
    const newPassword = form.get('newPassword')?.value;
    const confirmPassword = form.get('confirmPassword')?.value;
    return newPassword === confirmPassword ? null : { passwordMismatch: true };
  }

  @HostListener('document:keydown.enter', ['$event'])
  handleEnterKey(event: KeyboardEvent): void {
    // Only handle Enter if we're on the sign-up form and not in password dialog
    if (!this.open && !this.loading) {
      // If we're on step 1, go to step 2
      if (this.step === 1) {
        event.preventDefault();
        this.goToStep2();
      } else if (this.step === 2) {
        event.preventDefault();
        this.onSubmit();
      }
    }
  }

  get sf(): { [key: string]: AbstractControl } {
    return this.setPasswordForm.controls;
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

    this.authService.googleLogin(authRequest).subscribe({
      next: (response: ExternalAuthResponse) => {
        if (response.isSucceed) {
          if (response.requiresPasswordSetup === true) {
            this.newPassword = '';
            this.userEmail = response.email || '';
            if (response.token) {
              localStorage.setItem('tempToken', response.token);
            }
            this.openPasswordDialog();
            this._cdr.detectChanges();
          } else {
            localStorage.setItem('token', response.token || '');
            localStorage.setItem('role', response.role || '');
            toast.success('Đăng nhập Google thành công!');
            const role = this.authService.getRoleFromToken();
            this.handleRedirection(role);
            this._cdr.detectChanges();
          }
        } else {
          toast.error(response.errorMessage || 'Đăng nhập Google thất bại');
        }
      },
      error: (error: any) => {
        toast.error('Lỗi trong quá trình đăng nhập Google. Vui lòng thử lại.');
        console.error('Error during Google login (SignUp):', error);
        this._cdr.detectChanges();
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
    if (localStorage.getItem('tempToken')) {
      localStorage.removeItem('tempToken');
    }
  }

  setPassword(): void {
    this.submitted = true;
    this.errorMessage = '';
    if (this.setPasswordForm.invalid || this.loading) {
      this.errorMessage = 'Mật khẩu không hợp lệ! Vui lòng thử lại.';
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
    this.authService.setPassword(authRequest).subscribe({
      next: () => {
        toast.success('Đặt mật khẩu thành công!');
        this.closePasswordDialog();
        // Now redirect after successful password setup
        setTimeout(() => {
          this.loading = false;
          const role = this.authService.getRoleFromToken();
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

  get f(): { [key: string]: any } {
    return this.form.controls;
  }

  goToStep2(): void {
    this.submitted = true;
    if (
      this.f['email'].invalid ||
      this.f['password'].invalid ||
      this.f['confirmPassword'].invalid ||
      this.f['acceptTerm'].invalid
    ) {
      toast.error('Thông tin không hợp lệ!');
      return;
    }

    if (this.f['password'].value !== this.f['confirmPassword'].value) {
      this.f['confirmPassword'].setErrors({ notMatch: true });
      toast.error('Mật khẩu không khớp!');
      return;
    }

    this.step = 2;
    this.submitted = false;
  }

  backToStep1(): void {
    this.step = 1;
  }

  onSubmit(): void {
    this.submitted = true;
    if (this.form.invalid) {
      this.getFormValidationErrors().forEach((e) => toast.error(e));
      return;
    }

    this.loading = true;
    this.authService.register(this.form.value).subscribe({
      next: () => {
        toast.success('Đăng ký thành công!');
        this.router.navigate(['/auth/two-steps'], {
          queryParams: { email: this.form.value.email },
        });
      },
      error: (err: Error) => {
        this.loading = false;
        toast.error(err.message);
      },
    });
  }

  private getFormValidationErrors(): string[] {
    const errors: string[] = [];

    Object.keys(this.form.controls).forEach((key) => {
      const controlErrors = this.form.get(key)?.errors;
      if (controlErrors) {
        if (key === 'email' && controlErrors['required']) {
          errors.push('Email là bắt buộc.');
        } else if (key === 'email' && controlErrors['email']) {
          errors.push('Email không hợp lệ.');
        } else if (key === 'password' && controlErrors['required']) {
          errors.push('Mật khẩu là bắt buộc.');
        } else if (key === 'confirmPassword' && controlErrors['required']) {
          errors.push('Xác nhận mật khẩu là bắt buộc.');
        } else if (key === 'confirmPassword' && controlErrors['notMatch']) {
          errors.push('Mật khẩu không khớp.');
        } else if (key === 'acceptTerm' && controlErrors['required']) {
          errors.push('Bạn phải đồng ý với điều khoản.');
        } else if (key === 'phoneNumber' && controlErrors['required']) {
          errors.push('Số điện thoại là bắt buộc.');
        } else if (key === 'phoneNumber' && controlErrors['pattern']) {
          errors.push('Số điện thoại phải bắt đầu bằng 0 và dài 10 ký tự.');
        } else if (key === 'personName' && controlErrors['required']) {
          errors.push('Họ và tên là bắt buộc.');
        } else if (key === 'address' && controlErrors['required']) {
          errors.push('Địa chỉ là bắt buộc.');
        } else if (key === 'gender' && controlErrors['required']) {
          errors.push('Giới tính là bắt buộc.');
        } else if (key === 'dateOfBirth' && controlErrors['required']) {
          errors.push('Ngày sinh là bắt buộc.');
        }
      }
    });

    return errors;
  }

  toggleShowPassword(): void {
    this.showPassword = !this.showPassword;
  }

  toggleConfirmPasswordTextType(): void {
    this.confirmPasswordTextType = !this.confirmPasswordTextType;
  }
}
