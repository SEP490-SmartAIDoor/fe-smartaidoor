import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';
import { environment } from 'src/environments/environment';
import { Subscription } from '../models/subscription.model';
import { BaseResponse } from '../models/base-response.model';
import { PricingPlan, PricingTableData } from '../models/pricing-plan.model';
import { Guid } from 'guid-typescript';

// Define package type enum
export enum PackageType {
  Standard = 'STANDARD',
  Premium = 'PREMIUM',
  Small = 'SMALL',
}

@Injectable({
  providedIn: 'root',
})
export class SubscriptionService {
  private apiUrl = `${environment.BACKEND_API_URL}/api/subscriptions`;

  // Define package order priority with proper typing
  private readonly packageOrder: Record<PackageType, number> = {
    [PackageType.Standard]: 1,
    [PackageType.Premium]: 2,
    [PackageType.Small]: 3,
  };

  constructor(private http: HttpClient) {}

  getSubscriptions(): Observable<Subscription[]> {
    return this.http.get<BaseResponse<Subscription[]>>(this.apiUrl).pipe(map((response) => response.data));
  }

  getSubscriptionById(id: Guid): Observable<BaseResponse<Subscription>> {
    return this.http.get<BaseResponse<Subscription>>(`${this.apiUrl}/${id}`);
  }

  mapToPricingPlans(
    subscriptions: Subscription[],
    companyId: string | null,
    organizationId: string | null,
  ): PricingPlan[] {
    return subscriptions
      .filter((sub) => !sub.isDeleted)
      .map((sub) => ({
        id: sub.id as Guid,
        tier: sub.subscriptionName,
        price: this.formatPrice(sub.basePrice),
        period: this.formatPeriod(sub.durationMonths),
        durationMonths: sub.durationMonths,
        description: sub.description || '',
        features: this.getFeatures(sub),
        buttonText: 'Chọn gói',
        isPopular: sub.packageType === PackageType.Premium,
        code: sub.code,
        orderPriority: this.getPackageOrder(sub.packageType),
        companyId: companyId ? Guid.parse(companyId) : undefined,
        organizationId: organizationId ? Guid.parse(organizationId) : undefined,
      }))
      .sort((a, b) => a.orderPriority - b.orderPriority);
  }

  mapToPricingTableData(subscriptions: Subscription[]): PricingTableData[] {
    return subscriptions
      .filter((sub) => !sub.isDeleted)
      .map((sub) => ({
        tier: sub.subscriptionName,
        price: this.formatPrice(sub.basePrice),
        period: this.formatPeriod(sub.durationMonths),
        features: this.getFeaturesList(sub),
        orderPriority: this.getPackageOrder(sub.packageType),
      }))
      .sort((a, b) => a.orderPriority - b.orderPriority);
  }

  private getPackageOrder(packageType: string): number {
    return this.packageOrder[packageType as PackageType] || 999;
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
    return months === 1 ? 'month' : `${months} months`;
  }

  private getFeatures(subscription: Subscription): { text: string }[] {
    const features = [
      { text: `Up to ${subscription.deviceCount} ${subscription.deviceCount === 1 ? 'device' : 'devices'}` },
      { text: `${subscription.minEmployees}-${subscription.maxEmployees} employees` },
    ];

    if (subscription.description) {
      features.push({ text: subscription.description });
    }

    if (subscription.companyType) {
      features.push({ text: `Suitable for ${subscription.companyType.typeName} companies` });
    }

    return features;
  }

  private getFeaturesList(subscription: Subscription): string[] {
    const features = [
      `Up to ${subscription.deviceCount} ${subscription.deviceCount === 1 ? 'device' : 'devices'}`,
      `${subscription.minEmployees}-${subscription.maxEmployees} employees`,
    ];

    if (subscription.description) {
      features.push(subscription.description);
    }

    if (subscription.companyType) {
      features.push(`Suitable for ${subscription.companyType.typeName} companies`);
    }

    return features;
  }
}
