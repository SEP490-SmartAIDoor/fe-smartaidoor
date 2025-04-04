/* eslint-disable @typescript-eslint/naming-convention */
export interface EmployeeImportResponse {
    totalRecords: number;
    successCount: number;
    failureCount: number;
    results: EmployeeImportResult[];
}

export interface EmployeeImportResult {
    id?: string;
    employeeName: string;
    employeeEmail: string;
    success: boolean;
    errorMessage?: string;
    companyId?: string;
    phoneNumber?: string;
    status?: EmployeeStatus;
    position?: EmployeePosition;
}

export enum EmployeeStatus {
    ACTIVE = 'ACTIVE',
    INACTIVE = 'INACTIVE',
    SUSPENDED = 'SUSPENDED'
}

export enum EmployeePosition {
    MANAGER = 'MANAGER',
    OFFICER = 'OFFICER',
    DIRECTOR = 'DIRECTOR'
}