import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { SetForgotPasswordRequest } from 'src/app/core/models/set-forgot-password-request';
import { AuthenticationService } from 'src/app/core/services/authentication.service';
import { ButtonComponent } from 'src/app/shared/components/button/button.component';
import { toast } from 'ngx-sonner';

@Component({
  selector: 'app-new-password',
  templateUrl: './new-password.component.html',
  styleUrls: ['./new-password.component.scss'],
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink, ButtonComponent],
})
export class NewPasswordComponent implements OnInit {
  email: string = '';
  otp: string = '';
  newPassword: string = '';
  confirmPassword: string = '';
  loading: boolean = false;

  constructor(private authService: AuthenticationService, private router: Router, private route: ActivatedRoute) {}

  ngOnInit(): void {
    this.route.queryParamMap.subscribe((params) => {
      this.email = params.get('email') || '';
      this.otp = params.get('otp') || '';

      if (!this.email || !this.otp) {
        toast.error('Thông tin không hợp lệ. Vui lòng thử lại.');
        this.router.navigate(['/auth/forgot-password']);
        return;
      }
    });
  }

  onSubmit(): void {
    if (!this.newPassword) {
      toast.error('Vui lòng nhập mật khẩu mới!');
      return;
    }
    if (!this.confirmPassword) {
      toast.error('Vui lòng xác nhận mật khẩu mới!');
      return;
    }
    if (this.newPassword !== this.confirmPassword) {
      toast.error('Mật khẩu xác nhận không khớp!');
      return;
    }

    const request: SetForgotPasswordRequest = {
      email: this.email,
      otp: this.otp,
      newPassword: this.newPassword,
      confirmPassword: this.confirmPassword,
    };

    this.loading = true;
    this.authService.resetForgotPassword(request).subscribe({
      next: () => {
        this.loading = false;
        toast.success('Mật khẩu đã được cập nhật thành công.');
        this.router.navigate(['/auth/sign-in']);
      },
      error: (error) => {
        this.loading = false;
        toast.error(error.error?.message || 'Có lỗi xảy ra, vui lòng thử lại.');
      },
    });
  }
}
