import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, throwError } from 'rxjs';
import { catchError, map } from 'rxjs/operators';
import { environment } from 'src/environments/environment';
import { RegisterRequest } from 'src/app/modules/uikit/pages/table/model/request/register-request';
import { RegisterResponse } from 'src/app/modules/uikit/pages/table/model/responses/register-response';
import { VerifyOtpRequest } from 'src/app/modules/uikit/pages/table/model/request/verify-otp-request';
import { VerifyOtpResponse } from 'src/app/modules/uikit/pages/table/model/responses/verify-otp-response';

@Injectable({
  providedIn: 'root',
})
export class AuthenticationService {
  constructor(private http: HttpClient) {}

  // Khai báo rõ ràng kiểu trả về: Observable<RegisterResponse>
  register(model: RegisterRequest): Observable<RegisterResponse> {
    return this.http.post<RegisterResponse>(`${environment.BACKEND_API_URL}/api/auth/register`, model).pipe(
      map((response) => {
        console.log('Register response:', response);
        return response;
      }),
      catchError((error) => {
        console.error('Register error:', error);
        return throwError(() => new Error(error.error?.message || 'Register failed'));
      }),
    );
  }
  // Hàm verify OTP mới
  verifyOtp(model: VerifyOtpRequest): Observable<VerifyOtpResponse> {
    return this.http.post<VerifyOtpResponse>(`${environment.BACKEND_API_URL}/api/auth/otp`, model).pipe(
      map((response) => {
        console.log('Verify OTP response:', response);
        // { message: "OTP verified successfully. Your account is now active." }
        return response;
      }),
      catchError((error) => {
        console.error('Verify OTP error:', error);
        // Backend trả về code 400 kèm { message: "Invalid or expired OTP." }
        return throwError(() => new Error(error.error?.message || 'Verify OTP failed'));
      }),
    );
  }
}
