import { GateStatus } from 'src/app/modules/dashboard/models/gate.model';

export interface CreateOrUpdateGateRequest {
    gateName: string;
    model: string;
    gateStatus?: GateStatus;
    quantity: number;
}

export interface AssignGateBatchRequest {
    roomID: string;
    quantity: number;
}