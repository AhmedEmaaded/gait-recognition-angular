import { Component, ElementRef, inject, OnInit, QueryList, ViewChildren } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { CommonModule } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { AuthApiService } from '../../core/services/auth-api.service';

@Component({
  selector: 'app-otp',
  standalone: true,
  imports: [RouterLink, FormsModule, CommonModule],
  templateUrl: './otp.component.html',
  styleUrls: ['./otp.component.css']
})
export class OtpComponent implements OnInit {
  @ViewChildren('otpInput') otpInputs!: QueryList<ElementRef>;
  otp: string[] = ['', '', '', '', '', ''];
  readonly otpIndices = [0, 1, 2, 3, 4, 5] as const;
  loading = false;
  resendLoading = false;
  verificationEmail = '';
  errorMessage = '';

  private readonly router = inject(Router);
  private readonly authApi = inject(AuthApiService);

  ngOnInit() {
    this.verificationEmail = sessionStorage.getItem('pendingVerificationEmail') ?? '';
    if (!this.verificationEmail) {
      this.router.navigate(['/register']);
    }
  }

  get isComplete(): boolean {
    return this.otp.every((d) => d !== '');
  }

  onDigitChange(index: number, value: string) {
    // With ngModel, only update the array (no direct DOM writes) to avoid double input.
    const digits = String(value ?? '').replace(/\D/g, '');

    // If user typed/pasted multiple digits into one box, spread them.
    if (digits.length > 1) {
      const chars = digits.slice(0, 6 - index).split('');
      for (let i = 0; i < chars.length; i++) {
        this.otp[index + i] = chars[i];
      }
      const nextIndex = Math.min(index + chars.length, 5);
      queueMicrotask(() => this.otpInputs.toArray()[nextIndex]?.nativeElement.focus());
      return;
    }

    const val = digits.slice(-1);
    this.otp[index] = val;
    if (val && index < 5) {
      queueMicrotask(() => this.otpInputs.toArray()[index + 1]?.nativeElement.focus());
    }
  }

  onKeydown(index: number, event: KeyboardEvent) {
    if (event.key === 'Backspace' && !this.otp[index] && index > 0) {
      const prev = this.otpInputs.toArray()[index - 1];
      prev?.nativeElement.focus();
    }
  }

  onPaste(index: number, event: ClipboardEvent) {
    const text = event.clipboardData?.getData('text') ?? '';
    const digits = text.replace(/\D/g, '');
    if (!digits) return;
    event.preventDefault();

    const chars = digits.slice(0, 6 - index).split('');
    for (let i = 0; i < chars.length; i++) {
      this.otp[index + i] = chars[i];
    }
    const nextIndex = Math.min(index + chars.length, 5);
    queueMicrotask(() => this.otpInputs.toArray()[nextIndex]?.nativeElement.focus());
  }

  onVerify() {
    if (!this.isComplete || !this.verificationEmail) return;
    this.errorMessage = '';
    this.loading = true;
    const code = this.otp.join('');
    this.authApi.confirmEmail({ email: this.verificationEmail, otp: code }).subscribe({
      next: (res) => {
        this.loading = false;
        if (!res.success) {
          this.errorMessage = res.error ?? 'Verification failed.';
          return;
        }
        sessionStorage.removeItem('pendingVerificationEmail');
        this.router.navigate(['/login']);
      },
      error: (err: HttpErrorResponse) => {
        this.loading = false;
        const body = err.error as { error?: string };
        this.errorMessage =
          typeof body?.error === 'string' ? body.error : err.message || 'Unable to reach the server.';
      },
    });
  }

  onResend() {
    if (!this.verificationEmail) return;
    this.errorMessage = '';
    this.resendLoading = true;
    this.authApi.resendEmailOtp({ email: this.verificationEmail }).subscribe({
      next: (res) => {
        this.resendLoading = false;
        if (!res.success) {
          this.errorMessage = res.error ?? 'Could not resend code.';
        }
      },
      error: (err: HttpErrorResponse) => {
        this.resendLoading = false;
        const body = err.error as { error?: string };
        this.errorMessage =
          typeof body?.error === 'string' ? body.error : err.message || 'Unable to reach the server.';
      },
    });
  }
}
