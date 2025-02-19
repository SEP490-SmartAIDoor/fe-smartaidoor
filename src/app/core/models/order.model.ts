import { Guid } from 'guid-typescript';
import { Company } from './company.model';
import { Organization } from './organization.model';
import { Payment } from './payment.model';

export enum OrderType {
  New = 'NEW',
  Renewal = 'RENEWAL',
  Upgrade = 'UPGRADE',
}

export interface Order {
  id?: Guid;
  userId?: Guid;
  subscriptionIds: Guid[];
  totalPrice?: number;
  orderStatus?: string;
  code?: string;
  companyId: string;
  organizationId?: string;
  company?: Company;
  organization?: Organization;
  payment?: Payment;
  orderType: OrderType;
  startDate: Date;
  endDate: Date;
}
export interface OrderRequest {
  subscriptionIDs: Guid[];
  companyId: Guid;
}
