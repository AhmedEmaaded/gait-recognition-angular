import { inject, Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { environment } from '../../../environments/environment';

export interface ApiEnvelope<T> {
  success: boolean;
  data: T;
  error: string | null;
}

export interface GaitProfileDto {
  _id: string;
  status: string;
  condition: string;
  video_url: string;
  file_name: string;
  createdAt?: string;
}

@Injectable({ providedIn: 'root' })
export class GaitApiService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = environment.apiUrl;

  uploadVideo(file: File, body?: { description?: string; condition?: 'normal' | 'bag' | 'coat' }) {
    const form = new FormData();
    form.append('video', file, file.name);
    if (body?.description) form.append('description', body.description);
    if (body?.condition) form.append('condition', body.condition);
    return this.http.post<ApiEnvelope<GaitProfileDto>>(`${this.baseUrl}/api/gait/upload`, form);
  }
}

