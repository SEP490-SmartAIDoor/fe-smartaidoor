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
    quantityMin?: number | null;
    quantityMax?: number | null;
}

export interface SortConfig {
    column: string;
    direction: 'asc' | 'desc';
}

export interface FilterConfig {
    status: DeviceStatus | '';
    model: string;
    quantity: { min: number | null; max: number | null };
}