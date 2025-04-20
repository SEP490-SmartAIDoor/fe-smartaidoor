import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { environment } from 'src/environments/environment';
import { BaseResponse } from '../models/base-response.model';
import { Observable } from 'rxjs';
import { BasePagedResponse } from '../models/paged-response.model';
import { Gate } from '../models/gate.model';
import { AssignGateBatchRequest, CreateOrUpdateGateRequest } from '../models/gate-request';
import { GateRoomAssignmentResponse, UnassignGateFromRoomResponse } from '../models/gateroom-response';
import { UnassignGateFromRoomRequest } from '../models/roomgate-request';

@Injectable({
    providedIn: 'root'
})
export class GateService {
    private apiUrl = `${environment.BACKEND_API_URL}/api/gates`;

    constructor(private http: HttpClient) { }

    getPagedGates(
        pageIndex: number = 1,
        pageSize: number = 10,
        searchTerm: string = '',
        orderBy: string = '',
        sortDirection: string = 'asc'
    ): Observable<BasePagedResponse<Gate[]>> {
        let params = new HttpParams()
            .set('pageIndex', pageIndex.toString())
            .set('pageSize', pageSize.toString());

        if (searchTerm) {
            params = params.set('searchTerm', searchTerm);
        }

        if (orderBy) {
            params = params.set('orderBy', orderBy);
            params = params.set('sortDirection', sortDirection);
        }

        return this.http.get<BasePagedResponse<Gate[]>>(`${this.apiUrl}/paged`, { params });
    }

    getGateById(id: string): Observable<BaseResponse<Gate>> {
        return this.http.get<BaseResponse<Gate>>(`${this.apiUrl}/${id}`);
    }

    createGate(request: CreateOrUpdateGateRequest): Observable<BaseResponse<Gate>> {
        return this.http.post<BaseResponse<Gate>>(this.apiUrl, request);
    }

    updateGate(id: string, request: CreateOrUpdateGateRequest): Observable<BaseResponse<Gate>> {
        return this.http.put<BaseResponse<Gate>>(`${this.apiUrl}/${id}`, request);
    }

    deleteGate(id: string): Observable<BaseResponse<boolean>> {
        return this.http.delete<BaseResponse<boolean>>(`${this.apiUrl}/${id}`);
    }

    assignGateBatch(gateId: string, requests: AssignGateBatchRequest[]): Observable<BaseResponse<Gate>> {
        return this.http.post<BaseResponse<Gate>>(`${this.apiUrl}/${gateId}/batch`, requests);
    }

    getAllAssignedGatesWithRoomDetails(
        searchTerm?: string
    ): Observable<BaseResponse<GateRoomAssignmentResponse[]>> {
        let params = new HttpParams();
        if (searchTerm) {
            params = params.set('searchTerm', searchTerm);
        }

        return this.http.get<BaseResponse<GateRoomAssignmentResponse[]>>(`${this.apiUrl}/rooms`, { params });
    }

    unassignGateFromRoom(
        request: UnassignGateFromRoomRequest
    ): Observable<BaseResponse<UnassignGateFromRoomResponse>> {
        return this.http.post<BaseResponse<UnassignGateFromRoomResponse>>(`${this.apiUrl}/assignment/room`, request);
    }
}