/* eslint-disable @typescript-eslint/naming-convention */
import { EmployeeSchedule } from 'src/app/core/models/employee-schedule.model';
import { EmployeeAccessLogResponse } from './employee-access-log-response';
import { EmployeeFaceResponse } from './employee-face-response';

export interface EmployeeDetailResponse {
  id: string;
  companyId: string;
  employeeName: string;
  employeeEmail: string;
  phoneNumber: string;
  status: EmployeeStatus;
  position: EmployeePosition;
  employeeFaces: EmployeeFaceResponse[];
  employeeSchedules: EmployeeSchedule[];
  accessLogs: EmployeeAccessLogResponse[];
}

export enum EmployeeStatus {
  ACTIVE = 'ACTIVE',
  INACTIVE = 'INACTIVE',
  SUSPENDED = 'SUSPENDED',
}

export enum EmployeePosition {
  MANAGER = 'MANAGER',
  OFFICER = 'OFFICER',
  DIRECTOR = 'DIRECTOR',
}

export const EmployeeStatusMap = {
  [EmployeeStatus.ACTIVE]: 'Đang làm việc',
  [EmployeeStatus.INACTIVE]: 'Đã nghỉ việc',
  [EmployeeStatus.SUSPENDED]: 'Tạm đình chỉ',
};

export const EmployeePositionMap = {
  [EmployeePosition.MANAGER]: 'Quản lý',
  [EmployeePosition.OFFICER]: 'Nhân viên',
  [EmployeePosition.DIRECTOR]: 'Giám đốc',
};
