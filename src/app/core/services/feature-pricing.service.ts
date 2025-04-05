import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from 'src/environments/environment';
import { Guid } from 'guid-typescript';
import { FeaturePricing, FeatureType } from '../models/feature-pricing.model';
import { BaseResponse } from '../models/base-response.model';

@Injectable({
  providedIn: 'root',
})
export class FeaturePricingService {
  private apiUrl = `${environment.BACKEND_API_URL}/api/feature-pricings`;

  constructor(private http: HttpClient) {}

  /**
   * Get all feature pricings with pagination, filtering, and search
   */
  getAll(
    pageIndex: number = 1,
    pageSize: number = 10,
    searchTerm: string = '',
    featureType?: FeatureType,
  ): Observable<BaseResponse<FeaturePricing[]>> {
    let params = new HttpParams().set('pageIndex', pageIndex.toString()).set('pageSize', pageSize.toString());

    if (searchTerm) {
      params = params.set('searchTerm', searchTerm);
    }

    if (featureType !== undefined) {
      params = params.set('featureType', featureType);
    }

    return this.http.get<BaseResponse<FeaturePricing[]>>(this.apiUrl, { params });
  }

  /**
   * Update the price of a feature
   */
  updatePrice(id: string | Guid, price: number): Observable<BaseResponse<FeaturePricing>> {
    const idString = id instanceof Guid ? id.toString() : id;
    return this.http.put<BaseResponse<FeaturePricing>>(`${this.apiUrl}/price/${idString}`, price);
  }
}
