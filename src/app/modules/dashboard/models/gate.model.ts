import { GateAssignmentDetailResponse } from './gate-assigment.model';

/* eslint-disable @typescript-eslint/naming-convention */
export interface Gate {
  gateID: string;
  gateName: string;
  status: GateStatus;
  model: string;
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

