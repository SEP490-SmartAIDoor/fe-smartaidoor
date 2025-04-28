import { Component, ElementRef, OnInit, QueryList, ViewChildren } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { AuthenticationService } from 'src/app/core/services/authentication.service';
import { toast } from 'ngx-sonner';

@Component({
  selector: 'app-two-steps',
  templateUrl: './two-steps.component.html',
  styleUrls: ['./two-steps.component.scss'],
})
export class TwoStepsComponent implements OnInit {
  public inputs: string[] = new Array(6).fill('');
  public email = 'test@example.com';
  public loading = false;

  @ViewChildren('otpInput') otpInputs!: QueryList<ElementRef>;

  constructor(private authService: AuthenticationService, private router: Router, private route: ActivatedRoute) {}

  ngOnInit(): void {
    this.route.queryParamMap.subscribe((params) => {
      this.email = params.get('email') || '';
      if (!this.email) {
        toast.error('Không tìm thấy email. Vui lòng thử lại.');
        this.router.navigate(['/auth/sign-in']);
      }
    });
  }

  onInputChange(index: number, event: any): void {
    const input = event.target as HTMLInputElement;
    // Chỉ lấy 1 ký tự cuối số
    const clean = input.value.replace(/[^0-9]/g, '').slice(-1);
    this.inputs[index] = clean;
    input.value = clean;
  }

  onPaste(event: ClipboardEvent): void {
    event.preventDefault();
    const pastedData = event.clipboardData?.getData('text')?.trim() || '';
    const numericData = pastedData.replace(/[^0-9]/g, '').substring(0, 6);

    for (let j = 0; j < this.inputs.length; j++) {
      this.inputs[j] = numericData[j] || '';
      const el = this.otpInputs.toArray()[j]?.nativeElement;
      if (el) el.value = this.inputs[j];
    }
  }

  onSubmit(): void {
    const otp = this.inputs.join('');
    if (otp.length < 6) {
      toast.error('Vui lòng nhập đầy đủ mã xác minh!');
      return;
    }

    this.loading = true;
    this.authService.verifyOtp({ email: this.email, otp }).subscribe({
      next: () => {
        toast.success('Xác minh thành công!');
        this.router.navigate(['/dashboard']);
      },
      error: () => {
        toast.error('Xác minh thất bại, vui lòng kiểm tra lại mã OTP!');
        this.loading = false;
      },
      complete: () => {
        this.loading = false;
      },
    });
  }
}
