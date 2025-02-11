export interface Payment {
  id: string;
  amount: number;
  userId: string;
  orderId: string;
  personName: string;
  status: string;
  method: string;
}

export interface CustomPaymentRequest {
  orderId: string;
}

export interface PaymentResponse {
  message: string;
  payUrl: string;
}
