export interface SubscriptionResponse {
  subscriptionName: string;
  packageType: string;
  maxEmployees: number;
  deviceCount: number;
  description: string;
  durationMonths: number;
}

export interface CustomerSubscriptionInfo {
  userID: string;
  personName: string;
  email: string;
  phoneNumber: string;
  organizationName: string;
  organizationID: string;
  companyName: string;
  companyID: string;
  totalDevicesLimit: number;
  currentAssignedDevices: number;
}

export interface CustomerSubscriptionDisplay {
  id: string;
  name: string;
  email: string;
  organization: string;
  company: string;
  devicesLimit: number;
  devicesUsed: number;
  remainingDevices: number;
  originalData: CustomerSubscriptionInfo;
}