import { ChangeDetectorRef, Component, ElementRef, HostListener, OnInit, Renderer2, ViewChild } from '@angular/core';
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
import { animate, state, style, transition, trigger } from '@angular/animations';

declare let google: any;

@Component({
  selector: 'app-sign-in',
  templateUrl: './sign-in.component.html',
  styleUrls: ['./sign-in.component.scss'],
  standalone: true,
  imports: [FormsModule, ReactiveFormsModule, RouterLink, AngularSvgIconModule, NgClass, NgIf, ButtonComponent],
  animations: [
    trigger('fadeIn', [
      state('void', style({ opacity: 0 })),
      transition(':enter', [animate('500ms ease-out', style({ opacity: 1 }))]),
    ]),
    trigger('fadeInUp', [
      state(
        'void',
        style({
          opacity: 0,
          transform: 'translateY(20px)',
        }),
      ),
      transition(':enter', [
        animate(
          '500ms ease-out',
          style({
            opacity: 1,
            transform: 'translateY(0)',
          }),
        ),
      ]),
    ]),
    trigger('formTransition', [
      state(
        'visible',
        style({
          opacity: 1,
          transform: 'translateX(0)',
          position: 'relative',
          zIndex: 1,
        }),
      ),
      state(
        'hidden',
        style({
          opacity: 0,
          transform: 'translateX(-30px)',
          position: 'absolute',
          zIndex: 0,
        }),
      ),
      transition('visible => hidden', [animate('400ms cubic-bezier(0.4, 0.0, 0.2, 1)')]),
      transition('hidden => visible', [animate('400ms cubic-bezier(0.4, 0.0, 0.2, 1)')]),
    ]),
  ],
})
export class SignInComponent implements OnInit {
  @ViewChild('loginForm') loginFormElement!: ElementRef;

  form!: FormGroup;
  setPasswordForm!: FormGroup;
  submitted = false;
  passwordTextType!: boolean;
  newPassword: string = '';
  userEmail: string = '';
  loading = false;
  googleLoading = false;
  forgotPasswordLoading = false;
  errorMessage: string = '';
  returnUrl: string = '/';
  isInitialized: boolean = false;
  formState: 'login' | 'setPassword' = 'login';
  showPasswordSetup = false;
  passwordSetupTextType = false;
  animationStates: { [key: string]: boolean } = {
    header: false,
    googleButton: false,
    divider: false,
    emailField: false,
    passwordField: false,
    options: false,
    loginButton: false,
    signupLink: false,
  };
  hasInitialized: boolean = false;

  constructor(
    private readonly _formBuilder: FormBuilder,
    private readonly _router: Router,
    private readonly _route: ActivatedRoute,
    private readonly _authService: AuthenticationService,
    private readonly _cdr: ChangeDetectorRef,
    private readonly _renderer: Renderer2,
  ) {}

  @HostListener('document:keydown.enter', ['$event'])
  handleEnterKey(event: KeyboardEvent): void {
    if (this.formState === 'login' && this.form && !this.loading) {
      event.preventDefault();
      this.onSubmit();
    }
  }

  ngOnInit(): void {
    document.body.classList.add('loading');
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
    const authContainer = document.querySelector('.auth-container');
    if (authContainer) {
      this._renderer.addClass(authContainer, 'initializing');
    }
    setTimeout(() => {
      this.startAnimationSequence();

      setTimeout(() => {
        document.body.classList.remove('loading');
        if (authContainer) {
          this._renderer.removeClass(authContainer, 'initializing');
          this._renderer.addClass(authContainer, 'initialized');
        }
        this.isInitialized = true;
        this._cdr.detectChanges();
      }, 300);
    }, 100);
  }

  startAnimationSequence(): void {
    if (this.hasInitialized) return;

    this.hasInitialized = true;
    const sequence = [
      'header',
      'googleButton',
      'divider',
      'emailField',
      'passwordField',
      'options',
      'loginButton',
      'signupLink',
    ];

    let delay = 0;
    const stepDelay = 150;

    sequence.forEach((item) => {
      setTimeout(() => {
        this.animationStates[item] = true;
        this._cdr.detectChanges();
      }, delay);
      delay += stepDelay;
    });
  }

  getAnimationState(element: string): string {
    return this.animationStates[element] ? 'visible' : 'hidden';
  }

  currentActiveForm(): FormGroup {
    return this.showPasswordSetup ? this.setPasswordForm : this.form;
  }

  togglePasswordSetupTextType(): void {
    this.passwordSetupTextType = !this.passwordSetupTextType;
  }

  addRippleEffect(event: MouseEvent): void {
    const button = event.currentTarget as HTMLElement;
    const ripple = this._renderer.createElement('span');

    const diameter = Math.max(button.clientWidth, button.clientHeight);
    const radius = diameter / 2;

    this._renderer.setStyle(ripple, 'width', `${diameter}px`);
    this._renderer.setStyle(ripple, 'height', `${diameter}px`);
    this._renderer.setStyle(ripple, 'left', `${event.clientX - (button.getBoundingClientRect().left + radius)}px`);
    this._renderer.setStyle(ripple, 'top', `${event.clientY - (button.getBoundingClientRect().top + radius)}px`);
    this._renderer.addClass(ripple, 'ripple');

    const existingRipples = button.getElementsByClassName('ripple');
    if (existingRipples.length > 0) {
      button.removeChild(existingRipples[0]);
    }

    this._renderer.appendChild(button, ripple);

    setTimeout(() => {
      if (ripple && ripple.parentNode) {
        ripple.parentNode.removeChild(ripple);
      }
    }, 800);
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

    if (this.showPasswordSetup) {
      this.handlePasswordSetup();
      return;
    }

    if (this.form.invalid || this.loading) {
      this.errorMessage = 'Đăng nhập không hợp lệ';
      toast.error(this.errorMessage);

      const formElement = document.querySelector('form');
      if (formElement) {
        this._renderer.addClass(formElement, 'animate-shake');
        setTimeout(() => {
          this._renderer.removeClass(formElement, 'animate-shake');
        }, 500);
      }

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

            const formElement = document.querySelector('form');
            if (formElement) {
              this._renderer.addClass(formElement, 'animate-shake');
              setTimeout(() => {
                this._renderer.removeClass(formElement, 'animate-shake');
              }, 500);
            }
          }
        },
        error: (error: Error) => {
          console.error('Login error:', error);
          toast.error('Đã có lỗi xảy ra, vui lòng thử lại sau');
          this.errorMessage = 'Đã có lỗi xảy ra, vui lòng thử lại sau';
        },
      });
  }

  handlePasswordSetup(): void {
    if (this.setPasswordForm.invalid || this.loading) {
      this.errorMessage = 'Thông tin không hợp lệ! Vui lòng thử lại.';
      toast.error(this.errorMessage);

      const invalidInputs = document.querySelectorAll('.is__invalid-input, .ng-invalid.ng-touched');
      invalidInputs.forEach((input) => {
        this._renderer.addClass(input, 'animate-shake');
        setTimeout(() => {
          this._renderer.removeClass(input, 'animate-shake');
        }, 500);
      });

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
        toast.success('Đặt mật khẩu thành công! Vui lòng đăng nhập để tiếp tục.');

        const formElement = document.querySelector('form');
        if (formElement) {
          this._renderer.addClass(formElement, 'animate-success');
        }

        setTimeout(() => {
          this.loading = false;
          this.showPasswordSetup = false;

          this.form.patchValue({
            email: this.userEmail,
            password: '',
          });

          if (localStorage.getItem('tempToken')) {
            localStorage.removeItem('tempToken');
          }

          this._cdr.detectChanges();

          setTimeout(() => {
            const passwordInput = document.getElementById('password');
            if (passwordInput) {
              passwordInput.focus();
            }
          }, 100);
        }, 1000);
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

    setTimeout(() => {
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
    }, 300);
  }

  googleLogin(event: Event): void {
    event.preventDefault();
    this.addRippleEffect(event as MouseEvent);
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
              toast.success('Đăng nhập Google thành công, vui lòng thiết lập mật khẩu để tiếp tục');
              this.newPassword = '';
              this.userEmail = response.email || '';
              if (response.token) {
                localStorage.setItem('tempToken', response.token);
              }

              this.showPasswordSetup = true;
              this._cdr.detectChanges();

              const formElement = document.querySelector('form');
              if (formElement) {
                this._renderer.addClass(formElement, 'animate-pulse-slow');
                setTimeout(() => {
                  this._renderer.removeClass(formElement, 'animate-pulse-slow');
                }, 800);
              }
            } else {
              toast.success('Đăng nhập Google thành công, chào mừng bạn quay trở lại');

              if (response.token) {
                localStorage.setItem('token', response.token || '');
                localStorage.setItem('role', response.role || '');
              }

              const role = this._authService.getRoleFromToken();
              this.handleRedirection(role);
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

  openPasswordForm(): void {
    this.formState = 'setPassword';
    this._cdr.detectChanges();
  }

  cancelPasswordSetup(): void {
    this.setPasswordForm.reset();
    this.showPasswordSetup = false;
    this.submitted = false;

    if (localStorage.getItem('tempToken')) {
      localStorage.removeItem('tempToken');
    }

    this._cdr.detectChanges();
    toast.info('Thiết lập mật khẩu đã bị hủy. Vui lòng đăng nhập lại.');
  }

  cancelSetPassword(): void {
    this.formState = 'login';
    this.setPasswordForm.reset();
    this.submitted = false;
    this._cdr.detectChanges();

    toast.info('Thiết lập mật khẩu đã bị hủy. Vui lòng đăng nhập lại.');
  }

  setPassword(): void {
    this.submitted = true;
    this.errorMessage = '';

    if (this.setPasswordForm.invalid || this.loading) {
      this.errorMessage = 'Đặt mật khẩu không hợp lệ! Vui lòng thử lại.';
      toast.error(this.errorMessage);

      const formElement = document.querySelector('.form-container:not([style*="display: none"]) form');
      if (formElement) {
        this._renderer.addClass(formElement, 'animate-shake');
        setTimeout(() => {
          this._renderer.removeClass(formElement, 'animate-shake');
        }, 500);
      }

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
        const formElement = document.querySelector('.form-container:not([style*="display: none"]) form');
        if (formElement) {
          this._renderer.addClass(formElement, 'animate-success');
        }

        setTimeout(() => {
          this.formState = 'login';
          this.loading = false;
          this._cdr.detectChanges();
          const role = this._authService.getRoleFromToken();
          this.handleRedirection(role);
        }, 1000);
      },
      error: (error): void => {
        this.loading = false;
        toast.error('Đặt mật khẩu thất bại. Vui lòng thử lại.');
        console.error('Failed to set password:', error);
      },
    });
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
