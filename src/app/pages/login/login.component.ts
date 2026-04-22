import { Component, inject } from '@angular/core';
import { RouterLink, Router } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { CommonModule } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { AuthApiService } from '../../core/services/auth-api.service';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [RouterLink, FormsModule, CommonModule],
  templateUrl: './login.component.html',
  styleUrls: ['./login.component.css']
})
export class LoginComponent {
  private readonly router = inject(Router);
  private readonly authApi = inject(AuthApiService);

  email = '';
  password = '';
  remember = false;
  showPass = false;
  loading = false;
  errorMessage = '';

  onSubmit() {
    this.errorMessage = '';
    this.loading = true;
    this.authApi.login({ email: this.email.trim().toLowerCase(), password: this.password }).subscribe({
      next: (res) => {
        this.loading = false;
        if (!res.success || !res.data) {
          this.errorMessage = res.error ?? 'Login failed.';
          return;
        }
        localStorage.setItem('accessToken', res.data.accessToken);
        localStorage.setItem('refreshToken', res.data.refreshToken);
        localStorage.setItem('user', JSON.stringify(res.data.user));
        if (this.remember) {
          localStorage.setItem('rememberLogin', '1');
        } else {
          localStorage.removeItem('rememberLogin');
        }
        this.router.navigate(['/dashboard']);
      },
      error: (err: HttpErrorResponse) => {
        this.loading = false;
        const body = err.error as { error?: string; details?: unknown };
        this.errorMessage =
          typeof body?.error === 'string' ? body.error : err.message || 'Unable to reach the server.';
      },
    });
  }
}
