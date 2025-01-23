import { CommonModule } from '@angular/common';
import { HttpClientModule } from '@angular/common/http';
import { Component, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { AngularSvgIconModule } from 'angular-svg-icon';
import { AuthenticationService } from 'src/app/core/services/authentication.service';
import { ButtonComponent } from 'src/app/shared/components/button/button.component';

@Component({
  selector: 'app-sign-up',
  templateUrl: './sign-up.component.html',
  styleUrls: ['./sign-up.component.scss'],
  standalone: true,
  imports: [CommonModule, FormsModule, ReactiveFormsModule, ButtonComponent, AngularSvgIconModule, HttpClientModule],
})
export class SignUpComponent implements OnInit {
  form!: FormGroup;
  submitted = false;
  step = 1;

  constructor(private fb: FormBuilder, private router: Router, private authService: AuthenticationService) {}

  ngOnInit(): void {
    this.form = this.fb.group({
      // STEP 1 fields
      email: ['', [Validators.required, Validators.email]],
      password: ['', [Validators.required]],
      confirmPassword: ['', [Validators.required]],
      acceptTerm: [false, Validators.requiredTrue],

      // STEP 2 fields
      personName: ['', [Validators.required]],
      phoneNumber: ['', [Validators.required, Validators.pattern('^0[0-9]{9,10}$')]],
      address: ['', [Validators.required]],
      gender: ['', [Validators.required]],
      dateOfBirth: ['', [Validators.required]],
    });
  }

  get f(): { [key: string]: any } {
    return this.form.controls;
  }

  // Chuyển sang Step 2
  goToStep2(): void {
    this.submitted = true;
    // Kiểm tra các trường step 1
    if (
      this.f['email'].invalid ||
      this.f['password'].invalid ||
      this.f['confirmPassword'].invalid ||
      this.f['acceptTerm'].invalid
    ) {
      return;
    }
    // Check password match
    if (this.f['password'].value !== this.f['confirmPassword'].value) {
      this.f['confirmPassword'].setErrors({ notMatch: true });
      return;
    }
    // Hợp lệ -> sang bước 2
    this.step = 2;
    this.submitted = false; // reset lỗi hiển thị cho step 2
  }

  // Quay lại Step 1
  backToStep1(): void {
    this.step = 1;
  }

  // Submit form (khi bấm nút "Sign up" ở Step 2)
  onSubmit(): void {
    this.submitted = true;
    if (this.form.invalid) {
      return;
    }

    // Tạo payload
    const { email, password, personName, phoneNumber, address, dateOfBirth, gender } = this.form.value;

    const payload = {
      email,
      password,
      personName,
      phoneNumber,
      address,
      dateOfBirth,
      gender,
    };

    console.log('Register payload:', payload);

    // Gọi API
    this.authService.register(payload).subscribe({
      next: (res) => {
        console.log('Registered successfully:', res);
        // Tuỳ ý, điều hướng sang Dashboard
        this.router.navigate(['/auth/two-steps'], {
          queryParams: { email: this.form.value.email },
        });
      },
      error: (err) => {
        // Xử lý lỗi (hiển thị thông báo, v.v.)
        console.error('Register error:', err.message);
      },
    });
  }
}
