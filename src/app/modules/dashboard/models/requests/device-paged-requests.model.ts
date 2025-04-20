import { DeviceStatus } from 'src/app/core/models/device.model';

export interface DevicePagedRequest {
    pageIndex: number;
    pageSize: number;
    searchTerm?: string;
    sortColumn?: string;
    sortDirection?: 'asc' | 'desc';
    orderBy?: string;
    model?: string;
    status?: DeviceStatus | '';
    code?: string;
}

export interface SortConfig {
    column: string;
    direction: 'asc' | 'desc';
}

export interface FilterConfig {
    status: string;
    model: string;
    code: string;
    serialNumber: string;
    city?: string;      // Added for city filtering
    district?: string;  // Added for district filtering
    address?: string;   // Added for address filtering
}