import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Router } from '@angular/router';
import { Observable } from 'rxjs';
import { ExternalAuthRequest } from 'src/app/modules/uikit/pages/table/model/requests/external-auth-request';
import { SetPasswordRequest } from 'src/app/modules/uikit/pages/table/model/requests/set-password-request';
import { ExternalAuthResponse } from 'src/app/modules/uikit/pages/table/model/responses/external-auth-response';
import { environment } from 'src/environments/environment';

@Injectable({
    providedIn: 'root',
})
export class AuthService {
    constructor(private http: HttpClient, private router: Router) {}

    // Google Authentication
    googleLogin(authRequest: ExternalAuthRequest): Observable<ExternalAuthResponse> {
      return this.http.post<ExternalAuthResponse>(`${environment.BACKEND_API_URL}/auth/google`, authRequest);
    }
    setPassword(request: SetPasswordRequest): Observable<any> {
      const tempToken = localStorage.getItem('tempToken');
      const headers = tempToken
        ? { Authorization: `Bearer ${tempToken}` }
        : undefined;
      return this.http.post<any>(`${environment.BACKEND_API_URL}/auth/set-password`, request, { headers });
    }
  }