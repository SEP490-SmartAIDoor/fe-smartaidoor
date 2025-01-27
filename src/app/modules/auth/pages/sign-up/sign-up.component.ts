import { Component, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { AuthenticationService } from 'src/app/core/services/authentication.service';
import { toast } from 'ngx-sonner';

@Component({
  selector: 'app-sign-up',
  templateUrl: './sign-up.component.html',
  styleUrls: ['./sign-up.component.scss'],
})
export class SignUpComponent implements OnInit {
  form!: FormGroup;
  submitted = false;
  step = 1;
  loading = false;
  showPassword = false;
  confirmPasswordTextType = false;

  constructor(private fb: FormBuilder, private router: Router, private authService: AuthenticationService) {}

  ngOnInit(): void {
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
      if (this.f['phoneNumber'].errors?.['pattern']) {
        toast.error('Số điện thoại phải bắt đầu bằng 0 và dài 10 ký tự');
      } else {
        toast.error('Thông tin không hợp lệ!');
      }
      return;
    }

    this.loading = true;
    const payload = this.form.value;

    this.authService.register(payload).subscribe({
      next: () => {
        toast.success('Đăng ký thành công!');
        this.router.navigate(['/auth/two-steps'], { queryParams: { email: payload.email } });
      },
      error: () => {
        toast.error('Đã xảy ra lỗi, vui lòng thử lại!');
        this.loading = false;
      },
      complete: () => {
        this.loading = false;
      },
    });
  }
  toggleShowPassword(): void {
    this.showPassword = !this.showPassword;
  }
  toggleConfirmPasswordTextType(): void {
    this.confirmPasswordTextType = !this.confirmPasswordTextType;
  }
}
