/* eslint-disable @typescript-eslint/naming-convention */
import { GateDevice } from './gatedevice.model';
import { RoomGate } from './roomgate.model';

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

export enum RoomType {
    OFFICE = 'OFFICE',
    MEETING = 'MEETING'
}

export enum GateStatus {
    ACTIVE = 'ACTIVE',
    INACTIVE = 'INACTIVE',
    MAINTENANCE = 'MAINTENANCE'
}
