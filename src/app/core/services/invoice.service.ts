import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from 'src/environments/environment';
import { InvoiceResponse } from '../models/invoice-response';
import { BaseResponse } from '../models/base-response.model';

@Injectable({
  providedIn: 'root',
})
export class InvoiceService {
  private apiUrl = `${environment.BACKEND_API_URL}/api/invoices`;

  constructor(private http: HttpClient) {}

  downloadInvoice(orderId: string): Observable<Blob> {
    return this.http.get(`${this.apiUrl}/?orderId=${orderId}`, {
      responseType: 'blob',
    });
  }
  getInvoicesByCompanyId(companyId: string): Observable<BaseResponse<InvoiceResponse[]>> {
    return this.http.get<BaseResponse<InvoiceResponse[]>>(`${this.apiUrl}/company?companyId=${companyId}`);
  }
}
