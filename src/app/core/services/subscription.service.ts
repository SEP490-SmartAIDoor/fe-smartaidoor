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

  // Define package order priority with proper typing
  private readonly packageOrder: Record<PackageType, number> = {
    [PackageType.Basic]: 2, // Basic đứng đầu
    [PackageType.Standard]: 0, // Standard đứng sau
    [PackageType.Premium]: 1, // Premium đứng cuối
    [PackageType.Enterprise]: 3, // Enterprise đứng cuối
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
    console.log('Subscriptions data:', subscriptions); // Check subscription data here
    return subscriptions
      .filter((sub) => !sub.isDeleted && !sub.subscriptionType && sub.durationMonths > 0) // Only main packages
      .map((sub) => {
        const packageType = sub.packageType || PackageType.Basic; // Fallback to 'Basic' if packageType is null
        return {
          id: sub.id as Guid,
          tier: sub.subscriptionName,
          price: this.formatPrice(sub.basePrice),
          period: this.formatPeriod(sub.durationMonths),
          durationMonths: sub.durationMonths,
          description: sub.description || '',
          features: this.getFeatures(sub),
          buttonText: 'Chọn gói',
          isPopular: packageType === PackageType.Premium,
          code: sub.code,
          orderPriority: this.getPackageOrder(packageType), // Sort based on packageType
          companyId: companyId ? Guid.parse(companyId) : undefined,
          organizationId: organizationId ? Guid.parse(organizationId) : undefined,
        };
      })
      .sort((a, b) => a.orderPriority - b.orderPriority); // Sort based on orderPriority
  }

  private getPackageOrder(packageType: PackageType): number {
    return this.packageOrder[packageType] || 999; // Đảm bảo giá trị mặc định là đúng
  }

  mapToPricingTableData(subscriptions: Subscription[]): PricingTableData[] {
    return subscriptions
      .filter((sub) => !sub.isDeleted && !sub.subscriptionType && sub.durationMonths > 0) // Lọc các gói hợp lệ
      .map((sub) => ({
        tier: sub.subscriptionName, // Tên gói dịch vụ
        price: this.formatPrice(sub.basePrice), // Giá của gói dịch vụ
        period: this.formatPeriod(sub.durationMonths), // Thời gian thanh toán
        features: this.getFeaturesList(sub), // Tính năng của gói
        orderPriority: this.getPackageOrder(sub.packageType), // Thứ tự sắp xếp theo loại gói
      }))
      .sort((a, b) => a.orderPriority - b.orderPriority); // Sắp xếp theo thứ tự ưu tiên từ Basic -> Standard -> Premium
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
      { text: `Có ${subscription.deviceCount} thiết bị` },
      { text: `Tối đa ${subscription.maxEmployees} nhân viên` },
    ];

    if (subscription.description) {
      features.push({ text: subscription.description });
    }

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
