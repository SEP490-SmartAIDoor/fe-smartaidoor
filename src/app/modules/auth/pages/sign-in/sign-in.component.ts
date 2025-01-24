import { Component, OnInit } from '@angular/core';
import { AbstractControl, FormBuilder, FormGroup, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { NgClass, NgIf } from '@angular/common';
import { AngularSvgIconModule } from 'angular-svg-icon';
import { ButtonComponent } from '../../../../shared/components/button/button.component';
import { AuthenticationService } from 'src/app/core/services/authentication.service';
import { finalize } from 'rxjs';
import { toast } from 'ngx-sonner';

@Component({
  selector: 'app-sign-in',
  templateUrl: './sign-in.component.html',
  styleUrls: ['./sign-in.component.scss'],
  standalone: true,
  imports: [FormsModule, ReactiveFormsModule, RouterLink, AngularSvgIconModule, NgClass, NgIf, ButtonComponent],
})
export class SignInComponent implements OnInit {
  form!: FormGroup;
  submitted = false;
  passwordTextType!: boolean;
  loading = false;
  errorMessage: string = '';
  returnUrl: string = '/';

  constructor(
    private readonly _formBuilder: FormBuilder,
    private readonly _router: Router,
    private readonly _route: ActivatedRoute,
    private readonly _authService: AuthenticationService,
  ) {}

  ngOnInit(): void {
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
  }

  get f(): { [key: string]: AbstractControl } {
    return this.form.controls;
  }

  togglePasswordTextType(): void {
    this.passwordTextType = !this.passwordTextType;
  }

  onSubmit(): void {
    this.errorMessage = '';

    if (this.form.invalid || this.loading) {
      this.errorMessage = 'Đăng nhập không hợp lệ';
      toast.success(this.errorMessage);
      return;
    }

    this.submitted = true;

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
}