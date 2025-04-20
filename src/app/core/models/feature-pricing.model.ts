import { Guid } from 'guid-typescript';

export enum FeatureType {
  Device = 'Device',
  Employee = 'Employee',
  Cloud = 'Cloud',
  MobileMaintenance = 'MobileMaintenance',
}

export interface FeaturePricing {
  id: string | Guid;
  featureName: string;
  price: number;
  featureType: FeatureType;
  createdDate?: Date;
  createdBy?: string;
  lastUpdatedDate?: Date;
}
