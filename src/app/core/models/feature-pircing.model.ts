import { Guid } from 'guid-typescript';

export enum FeatureType {
  Device = 'DEVICE',
  Employee = 'EMPLOYEE',
  Both = 'BOTH'
}

export interface FeaturePricing {
  id: string | Guid;
  featureName: string;
  price: number;
  featureType: FeatureType;
}

export interface PaginatedList<T> {
  items: T[];
  pageIndex: number;
  pageSize: number;
  totalCount: number;
  totalPages: number;
}

export interface BaseResponse<T> {
  success: boolean;
  message?: string;
  data: T;
  errors?: string[];
}