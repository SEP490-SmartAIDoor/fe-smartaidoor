import { GateAssignmentDetailResponse } from './gate-assigment.model';

/* eslint-disable @typescript-eslint/naming-convention */
export interface Gate {
  gateID: string;
  gateName: string;
  direction: GateDirection;
  status: GateStatus;
  price: number;
  model: string;
  permissionLevel: PermissionLevel;
  lastMaintenanceDate: Date;
  totalQuantity: number;
  totalAssigned: number;
  gateAssignments: GateAssignmentDetailResponse[];
}

export enum GateStatus {
  ACTIVE = 'ACTIVE',
  INACTIVE = 'INACTIVE',
  MAINTENANCE = 'MAINTENANCE',
}

export enum GateDirection {
  IN = 'IN',
  OUT = 'OUT',
  BOTH = 'BOTH',
}

export enum PermissionLevel {
  BASIC = 'BASIC',
  ADVANCED = 'ADVANCED',
  FULL = 'FULL',
  RETRICTED = 'RETRICTED',
}
