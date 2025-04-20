import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';
import { environment } from 'src/environments/environment';
import { PackageType, Subscription } from '../models/subscription.model';
import { BaseResponse } from '../models/base-response.model';
import { PricingPlan, PricingTableData } from '../models/pricing-plan.model';
import { Guid } from 'guid-typescript';

@Injectable({
  providedIn: 'root',
})
export class SubscriptionService {
  private apiUrl = `${environment.BACKEND_API_URL}/api/subscriptions`;

  private readonly packageOrder: Record<PackageType, number> = {
    [PackageType.Basic]: 0,
    [PackageType.Standard]: 1,
    [PackageType.Premium]: 2,
    [PackageType.Enterprise]: 3,
  };

  constructor(private http: HttpClient) {}

  getSubscriptions(): Observable<Subscription[]> {
    return this.http.get<BaseResponse<Subscription[]>>(this.apiUrl).pipe(map((response) => response.data));
  }

  createSubscription(subscription: any): Observable<BaseResponse<Subscription>> {
    const request = this.mapToCreateOrUpdateRequest(subscription);
    return this.http.post<BaseResponse<Subscription>>(this.apiUrl, request);
  }

  updateSubscription(id: string | Guid | undefined, subscription: any): Observable<BaseResponse<Subscription>> {
    if (!id) {
      throw new Error('Subscription ID is required');
    }
    const subscriptionId = id instanceof Guid ? id.toString() : id;
    const request = this.mapToCreateOrUpdateRequest(subscription, true);
    return this.http.put<BaseResponse<Subscription>>(`${this.apiUrl}/${subscriptionId}`, request);
  }

  deleteSubscription(id: string | Guid | undefined): Observable<BaseResponse<boolean>> {
    if (!id) {
      throw new Error('Subscription ID is required');
    }
    const subscriptionId = id instanceof Guid ? id.toString() : id;
    return this.http.delete<BaseResponse<boolean>>(`${this.apiUrl}/${subscriptionId}`);
  }

  getSubscriptionById(id: Guid): Observable<BaseResponse<Subscription>> {
    return this.http.get<BaseResponse<Subscription>>(`${this.apiUrl}/${id}`);
  }

  mapToPricingPlans(
    subscriptions: Subscription[],
    companyId: string | null,
    organizationId: string | null,
  ): PricingPlan[] {
    console.log('Subscriptions data:', subscriptions);
    return subscriptions
      .filter((sub) => !sub.isDeleted && !sub.subscriptionType && sub.durationMonths > 0)
      .map((sub) => {
        const packageType = sub.packageType || PackageType.Basic;
        return {
          id: sub.id as Guid,
          tier: sub.subscriptionName,
          price: this.formatPrice(sub.basePrice),
          period: this.formatPeriod(sub.durationMonths),
          durationMonths: sub.durationMonths,
          description: sub.description || '',
          features: this.getFeatures(sub),
          buttonText: 'Chọn gói',
          isPopular: packageType === PackageType.Standard,
          orderPriority: this.packageOrder[packageType],
          companyId: companyId ? Guid.parse(companyId) : undefined,
          organizationId: organizationId ? Guid.parse(organizationId) : undefined,
          maxEmployees: sub.maxEmployees,
          monthlyPrice: sub.monthlyPrice ? this.formatPrice(sub.monthlyPrice) : this.formatPrice(0),
        };
      })
      .sort((a, b) => a.orderPriority - b.orderPriority);
  }

  mapToPricingTableData(subscriptions: Subscription[]): PricingTableData[] {
    return subscriptions
      .filter((sub) => !sub.isDeleted && !sub.subscriptionType && sub.durationMonths > 0)
      .map((sub) => ({
        tier: sub.subscriptionName,
        price: this.formatPrice(sub.basePrice),
        period: this.formatPeriod(sub.durationMonths),
        features: this.getFeaturesList(sub),
        orderPriority: this.packageOrder[sub.packageType],
        // Use the monthlyPrice provided by the API and format it
        monthlyPrice: sub.monthlyPrice ? this.formatPrice(sub.monthlyPrice) : this.formatPrice(0),
      }))
      .sort((a, b) => a.orderPriority - b.orderPriority);
  }

  private formatPrice(price: number): string {
    return new Intl.NumberFormat('vi-VN', {
      style: 'currency',
      currency: 'VND',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(price);
  }

  private formatPeriod(months: number): string {
    return months === 1 ? '1 tháng' : `${months} tháng`;
  }

  private getFeatures(subscription: Subscription): { text: string }[] {
    const features = [
      { text: `${subscription.deviceCount} thiết bị` },
      { text: `Tối đa ${subscription.maxEmployees} nhân viên` },
    ];

    return features;
  }

  private getFeaturesList(subscription: Subscription): string[] {
    const features = [`Có ${subscription.deviceCount} thiết bị`, `Tối đa ${subscription.maxEmployees} nhân viên`];

    if (subscription.description) {
      features.push(subscription.description);
    }

    return features;
  }

  mapToCreateOrUpdateRequest(subscription: any, isUpdate: boolean = false): any {
    return {
      id: isUpdate ? subscription.id : undefined,
      companyTypeID: subscription.companyTypeID || subscription.companyTypeId,
      subscriptionName: subscription.subscriptionName,
      subscriptionType: subscription.subscriptionType,
      packageType: subscription.packageType,
      description: subscription.description,
      deviceCount: subscription.deviceCount,
      basePrice: subscription.basePrice,
      maxEmployees: subscription.maxEmployees,
      durationMonths: subscription.durationMonths || 0,
      code: subscription.code,
    };
  }
}
