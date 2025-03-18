export interface PaymentCallBackResponse {
  paymentId: string;
  orderId: string;
  amount: number;
  paymentStatus: 'COMPLETED' | 'FAILED';
  paymentMethod: 'VNPAY' | 'MOMO';
  orderInfo: string;
  companyId?: string;
  companyName?: string;
  organizationId?: string;
  organizationName?: string;
  paymentDate: string;
  message: string;
}
