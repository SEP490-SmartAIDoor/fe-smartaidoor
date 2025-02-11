import { Guid } from 'guid-typescript';
export interface Order {
  id?: Guid;
  userID?: Guid;
  subscriptionIDs: string[];
  totalPrice?: number;
  orderStatus?: string;
  code?: string;
  companyId: string;
  organizationId?: string;
}
