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
  public loading = false;

  constructor(private authService: AuthenticationService, private router: Router, private route: ActivatedRoute) {}

  ngOnInit(): void {
    this.route.queryParamMap.subscribe((params) => {
      this.email = params.get('email') || '';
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
