export interface Users {
  userId?: string;
  isSucceed?: boolean;
  personName?: string;
  email: string;
  password?: string;
  dateOfBirth?: Date | null;
  gender?: string;
  phoneNumber?: string;
  role?: string;
  createdDate?: Date;
  createdBy?: string;
  lastUpdatedBy?: string;
  lastUpdatedDate?: Date;
  isActived?: boolean;
  address?: string;
  token: string;
  refreshToken: string;
  expiration: Date;
}
