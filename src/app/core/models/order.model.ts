import { Guid } from 'guid-typescript';
import { Company } from './company.model';
import { Organization } from './organization.model';
import { Subscription } from './subscription.model';

export enum OrderType {
  New = 'NEW',
  Renewal = 'RENEWAL',
  Upgrade = 'UPGRADE',
}

export interface Order {
  id?: Guid;
  userId?: Guid;
  user?: UserDetailResponse;
  subscriptionIds: Guid[];
  subscriptions?: Subscription[];
  totalPrice?: number;
  orderStatus?: string;
  code?: string;
  companyId: string;
  organizationId?: string;
  company?: Company;
  organization?: Organization;
  startDate: Date;
  endDate: Date;
}

export interface OrderRequest {
  subscriptionIDs: Guid[];
  companyId: Guid;
}
export interface UserDetailResponse {
  id: Guid;
  personName: string;
  email: string;
}
