import { SubscriptionResponse } from './subscription-response';

export interface OrderResponse {
    id: string;
    orderDetailID: string;
    orderDate: Date;
    totalPrice: number;
    totalEmployees: number;
    totalDevices: number;
    basePrice: number;
    orderType: string;
    orderStatus: string;
    addonQuantity: number;
    subscription: SubscriptionResponse;
  }