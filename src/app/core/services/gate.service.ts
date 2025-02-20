import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { environment } from 'src/environments/environment';
import { BaseListResponse } from '../models/base-response.model';
import { Gate } from '../models/gate.model';
import { Observable } from 'rxjs';

@Injectable({
    providedIn: 'root'
})
export class GateService {
    private apiUrl = `${environment.BACKEND_API_URL}/api/gates`;

    constructor(private http: HttpClient) { }

    getGatesByRoom(
        roomId: string,
        pageNumber: number = 1,
        pageSize: number = 10,
        sortBy: string = '',
        sortDirection: string = 'asc',
        searchTerm: string = ''
    ): Observable<BaseListResponse<Gate>> {
        const params = new HttpParams()
            .set('pageNumber', pageNumber.toString())
            .set('pageSize', pageSize.toString())
            .set('sortBy', sortBy)
            .set('sortDirection', sortDirection)
            .set('searchTerm', searchTerm)
            .set('roomId', roomId);

        return this.http.get<BaseListResponse<Gate>>(`${this.apiUrl}/room`, { params });
    }
}