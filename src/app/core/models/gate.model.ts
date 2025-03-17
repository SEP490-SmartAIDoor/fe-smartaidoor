/* eslint-disable @typescript-eslint/naming-convention */
export interface Gate {
    gateID: string;
    gateName: string;
    gateStatus: GateStatus;
    price: number;
    model: string;
    totalQuantity: number;
    totalAssigned: number;
    createdDate: Date;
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
    permissionLevel: PermissionLevel;
    gateDirection: GateDirection;
}

export interface CreateOrUpdateGateRequest {
    gateName: string;
    price: number;
    model: string;
    gateStatus?: GateStatus;
    quantity: number;
}

export interface AssignGateBatchRequest {
    roomID: string;
    quantity: number;
    direction: GateDirection;
    permissionLevel: PermissionLevel;
    installDate: Date;
}

export enum GateStatus {
    ACTIVE = 'ACTIVE',
    INACTIVE = 'INACTIVE',
    MAINTENANCE = 'MAINTENANCE'
}

export enum PermissionLevel {
    BASIC = 'BASIC',
    ADVANCED = 'ADVANCED',
    FULL = 'FULL',
    RETRICTED = 'RETRICTED'
}

export enum GateDirection {
    IN = 'IN',
    OUT = 'OUT',
    BOTH = 'BOTH'
}