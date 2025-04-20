export interface AssignDeviceToCustomerRequest {
    deviceId: string;
    customerId: string;
    companyId: string;
}

export interface UnassignDeviceFromCustomerRequest {
    userID: string;
    deviceId: string;
}