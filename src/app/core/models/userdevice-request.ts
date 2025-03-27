export interface AssignDeviceToCustomerRequest {
    deviceId: string;
    customerId: string;
    companyId: string;
    quantity: number;
}

export interface UnassignDeviceFromCustomerRequest {
    userID: string;
    deviceId: string;
    quantity: number;
}