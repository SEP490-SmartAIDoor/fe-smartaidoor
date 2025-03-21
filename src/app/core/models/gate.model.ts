/* eslint-disable @typescript-eslint/naming-convention */
export interface Gate {
    gateID: string;
    gateName: string;
    gateStatus: GateStatus;
    model: string;
    totalQuantity: number;
    totalAssigned: number;
    createdDate: Date;
    companyID?: string;
    companyName?: string;
    organizationID?: string;
    organizationName?: string;
    gateDevices?: GateDevice[];
    gateAssignments: RoomGate[] | null;
}

export interface RoomGate {
    roomID: string;
    roomNumber: string;
    floor: string;
    locationName: string;
    companyName: string;
    organizationName: string;
    installDate: Date;
    assignedQuantity: number;
}

export interface GateDevice {
    deviceId: string;
    deviceName: string;
    model: string;
    companyId?: string;
    companyName?: string;
    organizationId?: string;
    organizationName?: string;
    assignedQuantity: number;
    startDate: Date;
    endDate: Date;
}

export interface GateRoomAssignmentResponse {
    assignmentId: string;
    assignedQuantity: number;
    installDate: Date;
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

export interface UnassignGateFromRoomRequest {
    gateId: string;
    roomId: string;
    quantity: number;
}

export interface UnassignGateFromRoomResponse {
    gateId: string;
    roomId: string;
    unassignedQuantity: number;
    remainingAssignedQuantity: number;
}

export enum RoomType {
    OFFICE = 'OFFICE',
    MEETING = 'MEETING'
}

export interface CreateOrUpdateGateRequest {
    gateName: string;
    model: string;
    gateStatus?: GateStatus;
    quantity: number;
}

export interface AssignGateBatchRequest {
    roomID: string;
    quantity: number;
    installDate: Date;
}

export enum GateStatus {
    ACTIVE = 'ACTIVE',
    INACTIVE = 'INACTIVE',
    MAINTENANCE = 'MAINTENANCE'
}