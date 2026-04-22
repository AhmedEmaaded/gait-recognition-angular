import { inject, Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { environment } from '../../../environments/environment';

export interface LoginResponseData {
  accessToken: string;
  refreshToken: string;
  user: {
    _id: string;
    fullName: string;
    email: string;
    phone?: string;
    role?: string;
  };
}

export interface ApiEnvelope<T> {
  success: boolean;
  data: T | null;
  error: string | null;
}

export interface SignupBody {
  fullName: string;
  email: string;
  password: string;
  confirmPassword: string;
  gender: 'male' | 'female';
  phone: string;
  role: string;
}

@Injectable({ providedIn: 'root' })
export class AuthApiService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = environment.apiUrl;

  login(body: { email: string; password: string }) {
    return this.http.post<ApiEnvelope<LoginResponseData>>(`${this.baseUrl}/api/auth/login`, body);
  }

  signup(body: SignupBody) {
    return this.http.post<ApiEnvelope<unknown>>(`${this.baseUrl}/api/auth/signup`, body);
  }

  confirmEmail(body: { email: string; otp: string }) {
    return this.http.patch<ApiEnvelope<unknown>>(`${this.baseUrl}/api/auth/confirm-email`, body);
  }

  resendEmailOtp(body: { email: string }) {
    return this.http.post<ApiEnvelope<unknown>>(`${this.baseUrl}/api/auth/resend-email-otp`, body);
  }
}
