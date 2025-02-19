import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from 'src/environments/environment';
import { BasePagedResponse } from '../models/paged-response.model';
import { RoomPagedRequest, RoomResponse } from '../models/room.model';

@Injectable({
    providedIn: 'root'
})
export class RoomService {
    private apiUrl = `${environment.BACKEND_API_URL}/api/rooms`;

    constructor(private http: HttpClient) { }

    getRooms(params: RoomPagedRequest): Observable<BasePagedResponse<RoomResponse[]>> {
        let httpParams = new HttpParams()
            .set('pageNumber', params.pageNumber.toString())
            .set('pageSize', params.pageSize.toString())
            .set('companyId', params.companyId.toString());

        if (params.searchTerm) {
            httpParams = httpParams.set('searchTerm', params.searchTerm);
        }

        if (params.sortBy) {
            httpParams = httpParams.set('sortBy', params.sortBy);
        }

        if (params.sortDirection) {
            httpParams = httpParams.set('sortDirection', params.sortDirection);
        }

        return this.http.get<BasePagedResponse<RoomResponse[]>>(`${this.apiUrl}/company`, { params: httpParams });
    }
}
