import { GateStatus } from './gate.model';
import { RoomType } from './room.model';

export interface GateRoomAssignmentResponse {
    assignmentId: string;
    assignedQuantity: number;
    gateId: string;
    gateName: string;
    gateModel: string;
    gateStatus: GateStatus;
    roomId: string;
    roomNumber: string;
    floor: string;
    roomDescription: string;
    roomType: RoomType;
    locationId: string;
    locationAddress: string;
    city: string;
    district: string;
    companyId: string;
    companyName: string;
    organizationId: string;
    organizationName: string;
}

export interface UnassignGateFromRoomResponse {
    gateId: string;
    roomId: string;
    unassignedQuantity: number;
    remainingAssignedQuantity: number;
}