export interface TransactionResponse {
  id: string;
  amount: number;
  userId: string;
  orderId: string;
  orderInfo: string;
  paymentId: string;
  status: string;
}
