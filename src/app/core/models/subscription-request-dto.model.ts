export interface SubscriptionRequestDto {
  id: number;
  fullName: string;
  organizationName: string;
  companyName: string;
  email: string;
  address: string;
  phoneNumber: string;
  note: string;
  deviceCount: number;
  employeeCount: number;
  createdDate: string;
  durationMonths: number;
  status: string;
}
