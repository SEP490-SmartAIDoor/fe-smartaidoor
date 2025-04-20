export interface DeviceAssignedByAdminResponse {
    deviceId: string;
    deviceName: string;
    serialNumber: string;
    code: string;
    model: string;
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
}

export interface CustomerInfoResponse {
    userId: string;
    personName: string;
    email: string;
    organizationId?: string;
    organizationName: string;
    companyId?: string;
    companyName?: string;
}

export interface InstallationInfo {
    startDate?: string | Date;
    gateId: string;
    gateName: string;
    roomId: string;
    roomName: string;
    floor: string;
    roomNumber: string;
    locationId?: string;
    address?: string;
    city?: string;
    district?: string;
}