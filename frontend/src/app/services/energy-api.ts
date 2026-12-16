import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

import { environment } from '../../environments/environment';
import { ProductionResponse } from '../models/production';

@Injectable({ providedIn: 'root' })
export class EnergyApi {
  private http = inject(HttpClient);

  getProduction(days = 30): Observable<ProductionResponse> {
    return this.http.get<ProductionResponse>(`${environment.apiUrl}/energy/production`, {
      params: { days },
    });
  }
}
