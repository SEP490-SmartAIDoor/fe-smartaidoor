import { Component, OnInit } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { CommonModule } from '@angular/common'; // <-- Cần import
import { ButtonComponent } from 'src/app/shared/components/button/button.component';
import { AuthenticationService } from 'src/app/core/services/authentication.service';

@Component({
  selector: 'app-two-steps',
  templateUrl: './two-steps.component.html',
  styleUrls: ['./two-steps.component.scss'],
  standalone: true,
  imports: [
    CommonModule, // <-- Thêm CommonModule để *ngFor hoạt động
    FormsModule,
    RouterLink,
    ButtonComponent,
  ],
})
export class TwoStepsComponent implements OnInit {
  // Mảng 6 ký tự OTP
  public inputs: string[] = new Array(6).fill('');
  public email = 'test@example.com';

  constructor(private authService: AuthenticationService, private router: Router, private route: ActivatedRoute) {}
  ngOnInit(): void {
    this.route.queryParamMap.subscribe((params) => {
      this.email = params.get('email') || '';
      console.log('Email from query param:', this.email);
    });
  }
  onSubmit(): void {
    // Ghép 6 ký tự thành chuỗi OTP
    const otp = this.inputs.join('');
    console.log('Submitted OTP:', otp);

    // Gọi API verifyOtp
    this.authService.verifyOtp({ email: this.email, otp }).subscribe({
      next: (res) => {
        console.log('Verify OTP success:', res.message);
        this.router.navigate(['/dashboard']);
      },
      error: (err) => {
        console.error('Verify OTP error:', err.message);
      },
    });
  }
}
