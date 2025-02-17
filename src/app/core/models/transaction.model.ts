type PaymentMethod = 'VNPAY' | 'MOMO';
export interface TransactionResponse {
  id: string;
  amount: number;
  userId: string;
  orderId: string;
  orderInfo: string;
  paymentId: string;
  status: string;
  paymentMethod: string;
  companyId?: string;
  companyName?: string;
  organizationId?: string;
  organizationName?: string;
}
