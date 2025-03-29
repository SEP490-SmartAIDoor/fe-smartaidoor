/* eslint-disable @typescript-eslint/naming-convention */
import { DeviceAssignment } from 'src/app/modules/dashboard/models/device-assigment.model';

export interface Device {
    deviceID: string;
    deviceName: string;
    serialNumber: string;
    manufacturer: string;
    model: string;
    status: DeviceStatus;
    manufactureDate: Date;
    totalQuantity: number;
    totalAssigned: number;
    companyID?: string;
    companyName?: string;
    organizationID?: string;
    organizationName?: string;
    deviceAssignments?: DeviceAssignment[];
}

export enum DeviceStatus {
    AVAILABLE = 'AVAILABLE',
    INSTALLED = 'INSTALLED',
    MAINTENANCE = 'MAINTENANCE',
}