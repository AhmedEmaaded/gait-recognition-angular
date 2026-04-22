import { Component, inject } from '@angular/core';
import { RouterLink, Router } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { CommonModule } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { AuthApiService } from '../../core/services/auth-api.service';

@Component({
  selector: 'app-register',
  standalone: true,
  imports: [RouterLink, FormsModule, CommonModule],
  templateUrl: './register.component.html',
  styleUrls: ['./register.component.css']
})
export class RegisterComponent {
  private readonly router = inject(Router);
  private readonly authApi = inject(AuthApiService);

  fullName = '';
  email = '';
  password = '';
  confirmPassword = '';
  gender: 'male' | 'female' = 'male';
  phone = '';
  role = 'Researcher';
  showPass = false;
  loading = false;
  errorMessage = '';
  roles = ['Admin', 'Researcher', 'Security Officer'];

  private readonly roleApiMap: Record<string, string> = {
    Admin: 'ADMIN',
    Researcher: 'RESEARCHER',
    'Security Officer': 'SECURITY_OFFICER',
  };

  onSubmit() {
    this.errorMessage = '';
    this.loading = true;
    const roleApi = this.roleApiMap[this.role] ?? 'USER';
    this.authApi
      .signup({
        fullName: this.fullName.trim(),
        email: this.email.trim().toLowerCase(),
        password: this.password,
        confirmPassword: this.confirmPassword,
        gender: this.gender,
        phone: this.phone.trim(),
        role: roleApi,
      })
      .subscribe({
        next: (res) => {
          this.loading = false;
          if (!res.success) {
            this.errorMessage = res.error ?? 'Signup failed.';
            return;
          }
          sessionStorage.setItem('pendingVerificationEmail', this.email.trim().toLowerCase());
          this.router.navigate(['/otp']);
        },
        error: (err: HttpErrorResponse) => {
          this.loading = false;
          const body = err.error as { error?: string; details?: unknown };
          if (body?.details) {
            this.errorMessage = 'Please check all fields match the requirements (password strength, Egyptian phone, etc.).';
          } else {
            this.errorMessage =
              typeof body?.error === 'string' ? body.error : err.message || 'Unable to reach the server.';
          }
        },
      });
  }
}
