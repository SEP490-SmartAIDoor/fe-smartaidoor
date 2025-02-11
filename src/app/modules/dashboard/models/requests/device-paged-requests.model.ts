import { DeviceStatus } from '../device.model';

export interface DevicePagedRequest {
    pageIndex: number;
    pageSize: number;
    searchTerm?: string;
    sortColumn?: string;
    sortDirection?: 'asc' | 'desc';
    priceMin?: number | null;
    priceMax?: number | null;
    status?: DeviceStatus | '';
    quantityMin?: number | null;
    quantityMax?: number | null;
}

export interface SortConfig {
    column: string;
    direction: 'asc' | 'desc';
}

export interface FilterConfig {
    price: { min: number | null; max: number | null };
    status: DeviceStatus | '';
    quantity: { min: number | null; max: number | null };
}