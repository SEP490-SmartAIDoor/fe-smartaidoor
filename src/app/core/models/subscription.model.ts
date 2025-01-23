import { Guid } from 'guid-typescript';
import { CompanyType } from './company-type.model';

export interface Subscription {
    companyTypeId?: string;
    id?: Guid;
    createdBy?: string;
    createdDate?: Date;
    lastUpdatedBy?: string;
    lastUpdatedDate?: Date;
    isDeleted?: boolean;
    subscriptionName: string;
    subscriptionDescription: string;
    faceCount: number;
    deviceCount: number;
    totalPrice: number;
    minEmployees: number;
    maxEmployees: number;
    durationMonths: number;
    packageType: string;
    subscriptionType: string;
    description?: string;
    code?: string;
    level: number;
    companyType?: CompanyType;
}