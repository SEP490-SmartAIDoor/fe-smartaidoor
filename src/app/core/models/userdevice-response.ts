export interface DeviceAssignedByAdminResponse {
    deviceId: string;
    deviceName: string;
    serialNumber: string;
    model: string;
    totalQuantity: number;
    totalAssigned: number;
    companyId?: string;
    customerInfo: CustomerInfoResponse;
    installationDates?: InstallationInfo[];
}

export interface UnassignDeviceFromCustomerResponse {
    deviceId: string;
    deviceName: string;
    serialNumber: string;
    userID: string;
    customerName: string;
    unassignedQuantity: number;
    remainingAssignedQuantity: number;
}

export interface CustomerInfoResponse {
    userId: string;
    personName: string;
    email: string;
    organizationName: string;
    deviceAssignments?: {
        startDate: Date;
        endDate: Date;
        quantity: number;
    }[];
}

export interface InstallationInfo {
    startDate: Date | null;
    gateId: string;
    gateName: string;
}