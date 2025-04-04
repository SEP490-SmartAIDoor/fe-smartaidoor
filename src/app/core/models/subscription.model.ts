import { Guid } from 'guid-typescript';

// Define subscription type enum from your models
export enum SubscriptionType {
  Device = 'DEVICE',
  Employee = 'EMPLOYEE',
  Both = 'BOTH',
}

// Define package type enum from your models
export enum PackageType {
  Basic = 'BASIC',
  Standard = 'STANDARD',
  Premium = 'PREMIUM',
  Enterprise = 'ENTERPRISE',
}

export interface Subscription {
  id?: string | Guid;
  companyTypeID?: string | Guid;
  parentSubscriptionId?: string | Guid;
  subscriptionName: string;
  packageType: PackageType;
  subscriptionType?: SubscriptionType;
  maxEmployees: number;
  description?: string;
  deviceCount: number;
  basePrice: number;
  durationMonths: number;
  isDeleted?: boolean;
  createdDate?: Date;
  createdBy?: string;
  updatedDate?: Date;
  updatedBy?: string;
  code?: string;
  minEmployees?: number;

  // Optional properties for UI components
  totalUsers?: number;

  // Features for subscription display - this property is used in select-subscription component
  features?: string[] | { text: string }[];
}

// If you need BaseResponse interface
export interface BaseResponse<T> {
  success: boolean;
  message?: string;
  data: T;
  errors?: any[];
}
