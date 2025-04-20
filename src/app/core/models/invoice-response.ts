import { Guid } from 'guid-typescript';
import { SubscriptionResponse } from './subscription-response';

export interface InvoiceResponse {
  orderId: Guid;
  paymentId: Guid;
  invoiceCode: string;
  invoiceDate: Date | string;
  paymentMethod: string;
  paymentStatus: string;
  orderCode: string;
  orderStatus: string;
  description: string;
  totalMaxEmployees: number;
  totalDevices: number;
  totalPrice: number;
  subscriptions: SubscriptionResponse[];
  companyName: string;
  organizationName: string;
  startDate?: Date | string;
  endDate?: Date | string;
  monthlyPrice?: number;
}
