import { AssignDeviceBatchRequest } from 'src/app/modules/dashboard/models/requests/device-requests.model';

export interface AssignMultipleDevicesToGateRequest {
    deviceId: string;
    assignments: AssignDeviceBatchRequest[];
}

export interface UnassignDeviceFromGateRequest {
    deviceId: string;
    gateId: string;
    quantity: number;
}