import { inject, Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { environment } from '../../../environments/environment';

export interface ApiEnvelope<T> {
  success: boolean;
  data: T | null;
  error: string | null;
}

export interface PredictResponse {
  feature_vector: number[][]; // FastAPI returns [ [ ...features ] ]
}

@Injectable({ providedIn: 'root' })
export class ModelApiService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = environment.apiUrl;

  predictImage(file: File) {
    const form = new FormData();
    form.append('file', file, file.name);
    return this.http.post<ApiEnvelope<PredictResponse>>(`${this.baseUrl}/api/model/predict`, form);
  }
}

