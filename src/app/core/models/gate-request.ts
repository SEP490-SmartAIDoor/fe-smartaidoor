import { GateStatus } from 'src/app/modules/dashboard/models/gate.model';

export interface CreateOrUpdateGateRequest {
    gateName: string;
    model: string;
    gateStatus?: GateStatus;
    desription?: string;
}

export interface AssignGateBatchRequest {
    roomID: string;
}