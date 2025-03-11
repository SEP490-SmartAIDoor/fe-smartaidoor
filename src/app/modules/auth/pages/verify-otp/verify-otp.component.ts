import { Component, ElementRef, OnInit, QueryList, ViewChildren } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { ButtonComponent } from 'src/app/shared/components/button/button.component';
import { AuthenticationService } from 'src/app/core/services/authentication.service';
import { toast } from 'ngx-sonner';

@Component({
  selector: 'app-verify-otp',
  templateUrl: './verify-otp.component.html',
  styleUrls: ['./verify-otp.component.scss'],
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink, ButtonComponent],
})
export class VerifyOtpComponent implements OnInit {
  email: string = '';
  otpDigits: string[] = new Array(6).fill('');
  loading: boolean = false;
  resendLoading: boolean = false;

  @ViewChildren('otpInput') otpInputs!: QueryList<ElementRef>;

  constructor(private authService: AuthenticationService, private router: Router, private route: ActivatedRoute) {}

  ngOnInit(): void {
    this.route.queryParamMap.subscribe((params) => {
      this.email = params.get('email') || '';

      if (!this.email) {
        toast.error('Không tìm thấy email. Vui lòng thử lại.');
        this.router.navigate(['/auth/forgot-password']);
        return;
      }

      setTimeout(() => {
        if (this.otpInputs && this.otpInputs.first) {
          this.otpInputs.first.nativeElement.focus();
        }
      }, 500);
    });
  }

  onInputChange(index: number, event: any): void {
    const input = event.target;
    const value = input.value;

    if (value) {
      const numericValue = value.replace(/[^0-9]/g, '');

      const lastChar = numericValue.length > 1 ? numericValue.slice(-1) : numericValue;

      this.otpDigits[index] = lastChar;
      input.value = lastChar;

      if (index < this.otpDigits.length - 1) {
        setTimeout(() => {
          const nextInput = this.otpInputs.toArray()[index + 1].nativeElement;
          nextInput.focus();
        }, 10);
      }
    } else {
      this.otpDigits[index] = '';
    }
  }

  onKeyDown(index: number, event: KeyboardEvent): void {
    if (event.key === 'Backspace') {
      if (!this.otpDigits[index] && index > 0) {
        event.preventDefault();
        const prevInput = this.otpInputs.toArray()[index - 1].nativeElement;
        prevInput.focus();

        setTimeout(() => {
          prevInput.setSelectionRange(prevInput.value.length, prevInput.value.length);
        }, 10);
      }
    }
  }

  onFocus(index: number): void {
    const input = this.otpInputs.toArray()[index].nativeElement;
    setTimeout(() => {
      input.setSelectionRange(input.value.length, input.value.length);
    }, 10);
  }

  onPaste(event: ClipboardEvent): void {
    event.preventDefault();
    if (!event.clipboardData) return;

    const pastedData = event.clipboardData.getData('text');
    const numericData = pastedData.replace(/[^0-9]/g, '').substring(0, this.otpDigits.length);

    for (let i = 0; i < numericData.length; i++) {
      if (i < this.otpDigits.length) {
        this.otpDigits[i] = numericData[i];
        const input = this.otpInputs.toArray()[i].nativeElement;
        input.value = numericData[i];
      }
    }

    if (numericData.length < this.otpDigits.length) {
      setTimeout(() => {
        const nextInput = this.otpInputs.toArray()[numericData.length].nativeElement;
        nextInput.focus();
      }, 10);
    } else if (numericData.length === this.otpDigits.length) {
      setTimeout(() => {
        const lastInput = this.otpInputs.toArray()[this.otpDigits.length - 1].nativeElement;
        lastInput.focus();
      }, 10);
    }
  }

  onSubmit(): void {
    const otp = this.otpDigits.join('');
    if (!otp || otp.length < 6) {
      toast.error('Vui lòng nhập đủ 6 ký tự OTP!');
      return;
    }

    this.loading = true;
    this.authService.verifyForgotPasswordOtp(this.email, otp).subscribe({
      next: (response) => {
        this.loading = false;
        toast.success(response.message || 'Xác thực OTP thành công.');
        this.router.navigate(['/auth/new-password'], {
          queryParams: {
            email: this.email,
            otp: otp,
          },
        });
      },
      error: (response) => {
        this.loading = false;
        toast.error(response.message || 'Có lỗi xảy ra khi xác thực OTP.');
      },
    });
  }

  resendOtp(): void {
    this.resendLoading = true;
    this.authService.forgotPassword(this.email).subscribe({
      next: (response) => {
        this.resendLoading = false;
        toast.success(response.message || 'Mã OTP mới đã được gửi.');
      },
      error: (error) => {
        this.resendLoading = false;
        toast.error(error.error?.message || 'Không thể gửi lại mã OTP.');
      },
    });
  }
}
