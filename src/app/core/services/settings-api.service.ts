import { inject, Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { environment } from '../../../environments/environment';

export interface SettingsEnvelope<T> {
  success: boolean;
  data: T;
  error: null;
}

export interface ProfileDto {
  fullName: string;
  email: string;
  role: string;
  institution: string;
}

/** Matches Mongoose Setting model exposed by GET/PATCH /api/settings/model */
export interface ModelConfigDto {
  similarityThreshold: number;
  frameSamplingRate: number;
}

@Injectable({ providedIn: 'root' })
export class SettingsApiService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = environment.apiUrl;

  getProfile() {
    return this.http.get<SettingsEnvelope<ProfileDto>>(`${this.baseUrl}/api/settings/profile`);
  }

  patchProfile(body: { fullName?: string; institution?: string }) {
    return this.http.patch<SettingsEnvelope<ProfileDto>>(`${this.baseUrl}/api/settings/profile`, body);
  }

  getModelConfig() {
    return this.http.get<SettingsEnvelope<ModelConfigDto>>(`${this.baseUrl}/api/settings/model`);
  }

  patchModel(body: ModelConfigDto) {
    return this.http.patch<SettingsEnvelope<ModelConfigDto>>(`${this.baseUrl}/api/settings/model`, body);
  }
}
