import { Component } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { ButtonComponent } from 'src/app/shared/components/button/button.component';
import { AuthenticationService } from 'src/app/core/services/authentication.service';
import { toast } from 'ngx-sonner';

@Component({
  selector: 'app-forgot-password',
  templateUrl: './forgot-password.component.html',
  styleUrls: ['./forgot-password.component.scss'],
  standalone: true,
  imports: [FormsModule, RouterLink, ButtonComponent],
})
export class ForgotPasswordComponent {
  email: string = '';
  loading: boolean = false;

  constructor(private authService: AuthenticationService, private router: Router) {}

  onSubmit(): void {
    if (!this.email) {
      toast.error('Vui lòng nhập địa chỉ email.');
      return;
    }

    this.loading = true;
    this.authService.forgotPassword(this.email).subscribe({
      next: (response) => {
        this.loading = false;
        toast.success(response.message);
        this.router.navigate(['/auth/verify-otp'], { queryParams: { email: this.email } });
      },
      error: (error) => {
        this.loading = false;
        toast.error(error.message || 'Có lỗi xảy ra khi gửi yêu cầu quên mật khẩu.');
      },
    });
  }
}
