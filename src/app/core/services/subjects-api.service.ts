import { inject, Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { environment } from '../../../environments/environment';

export interface ApiEnvelope<T> {
  success: boolean;
  data: T;
  error: string | null;
}

export interface SubjectDto {
  _id: string;
  name: string;
  age: number;
  gender: 'Male' | 'Female';
  status: 'Enrolled' | 'Pending';
  accuracy: number;
  videos: number;
  lastSeen: string;
  createdAt?: string;
}

@Injectable({ providedIn: 'root' })
export class SubjectsApiService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = environment.apiUrl;

  list() {
    return this.http.get<ApiEnvelope<SubjectDto[]>>(`${this.baseUrl}/api/subjects`);
  }

  create(body: { name: string; age: number; gender: 'Male' | 'Female' }) {
    return this.http.post<ApiEnvelope<SubjectDto>>(`${this.baseUrl}/api/subjects`, body);
  }
}

