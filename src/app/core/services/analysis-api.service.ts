import { inject, Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { environment } from '../../../environments/environment';

export interface ApiEnvelope<T> {
  success: boolean;
  data: T;
  error: string | null;
}

export interface AnalysisHistoryResponse {
  analyses: AnalysisDto[];
  pagination: {
    current_page: number;
    total_pages: number;
    total_records: number;
    limit: number;
  };
}

export interface GaitProfileDto {
  _id: string;
  condition?: 'normal' | 'bag' | 'coat';
  status?: 'pending' | 'processing' | 'completed' | 'failed';
  file_name?: string;
  video_url?: string;
  createdAt?: string;
}

export interface AnalysisDto {
  _id: string;
  status: 'pending' | 'processing' | 'completed' | 'failed';
  confidence_score?: number;
  result?: { gait_pattern?: string };
  createdAt?: string;
  completed_at?: string;
  gait_profile_id?: GaitProfileDto;
}

@Injectable({ providedIn: 'root' })
export class AnalysisApiService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = environment.apiUrl;

  run(profileId: string) {
    return this.http.post<ApiEnvelope<AnalysisDto>>(`${this.baseUrl}/api/analysis/run`, {
      gait_profile_id: profileId,
    });
  }

  getById(analysisId: string) {
    return this.http.get<ApiEnvelope<AnalysisDto>>(
      `${this.baseUrl}/api/analysis/${encodeURIComponent(analysisId)}`
    );
  }

  listHistory(opts?: { page?: number; limit?: number; status?: string }) {
    let params = new HttpParams();
    if (opts?.page) params = params.set('page', String(opts.page));
    if (opts?.limit) params = params.set('limit', String(opts.limit));
    if (opts?.status) params = params.set('status', opts.status);
    return this.http.get<ApiEnvelope<AnalysisHistoryResponse>>(`${this.baseUrl}/api/analysis`, { params });
  }

  getProfileHistory(profileId: string, opts?: { page?: number; limit?: number }) {
    let params = new HttpParams();
    if (opts?.page) params = params.set('page', String(opts.page));
    if (opts?.limit) params = params.set('limit', String(opts.limit));
    return this.http.get<ApiEnvelope<{ gait_profile_id: string; analyses: AnalysisDto[] }>>(
      `${this.baseUrl}/api/analysis/profile/${encodeURIComponent(profileId)}/history`,
      { params }
    );
  }
}

