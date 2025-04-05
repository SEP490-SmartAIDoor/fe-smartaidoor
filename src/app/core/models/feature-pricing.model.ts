import { Guid } from 'guid-typescript';

export enum FeatureType {
  Device = 'DEVICE',
  Employee = 'EMPLOYEE',
  Both = 'BOTH',
}

export interface FeaturePricing {
  id: string | Guid;
  featureName: string;
  price: number;
  featureType: FeatureType;
  createdDate?: Date;
  createdBy?: string;
}
