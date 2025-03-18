import { Guid } from 'guid-typescript';

export interface InvoiceResponse {
  orderId: Guid;
  paymentId: Guid;
  invoiceCode: string;
  invoiceDate: Date;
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
}

export interface SubscriptionResponse {
  subscriptionName: string;
  packageType: string;
  maxEmployees: number;
  deviceCount: number;
  description: string;
  durationMonths: number;
}
