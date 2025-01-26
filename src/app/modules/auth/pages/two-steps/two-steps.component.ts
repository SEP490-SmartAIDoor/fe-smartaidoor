import { Component, OnInit } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { AuthenticationService } from 'src/app/core/services/authentication.service';
import { toast } from 'ngx-sonner'; // Thêm toast để hiển thị thông báo

@Component({
  selector: 'app-two-steps',
  templateUrl: './two-steps.component.html',
  styleUrls: ['./two-steps.component.scss'],
})
export class TwoStepsComponent implements OnInit {
  public inputs: string[] = new Array(6).fill('');
  public email = 'test@example.com';
  public loading = false; // Loading state

  constructor(private authService: AuthenticationService, private router: Router, private route: ActivatedRoute) {}

  ngOnInit(): void {
    this.route.queryParamMap.subscribe((params) => {
      this.email = params.get('email') || '';
      console.log('Email từ query param:', this.email);
    });
  }

  onSubmit(): void {
    const otp = this.inputs.join('');
    if (otp.length < 6) {
      toast.error('Vui lòng nhập đầy đủ mã xác minh!');
      return;
    }

    this.loading = true; // Bắt đầu trạng thái loading
    this.authService.verifyOtp({ email: this.email, otp }).subscribe({
      next: (res) => {
        toast.success('Xác minh thành công!');
        console.log('Xác minh OTP thành công:', res.message);
        this.router.navigate(['/dashboard']);
      },
      error: (err) => {
        toast.error('Xác minh thất bại, vui lòng kiểm tra lại mã OTP!');
        console.error('Lỗi xác minh OTP:', err.message);
        this.loading = false; // Kết thúc trạng thái loading
      },
      complete: () => {
        this.loading = false; // Kết thúc trạng thái loading
      },
    });
  }
}
