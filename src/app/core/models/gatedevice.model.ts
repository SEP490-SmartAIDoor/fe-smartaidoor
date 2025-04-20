export interface GateDevice {
    deviceId: string;
    deviceName: string;
    deviceModel: string;
    companyId?: string;
    companyName?: string;
    organizationId?: string;
    organizationName?: string;
    startDate: Date;
    endDate: Date;
}