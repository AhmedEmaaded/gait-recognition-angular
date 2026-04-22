import { Component, inject, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { SidebarComponent } from '../../shared/sidebar/sidebar.component';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { HttpErrorResponse } from '@angular/common/http';
import { forkJoin } from 'rxjs';
import { SettingsApiService } from '../../core/services/settings-api.service';

export type NotifKey = 'email' | 'desktop' | 'sms' | 'highConf' | 'noMatch' | 'weekly';

@Component({
  selector: 'app-settings',
  standalone: true,
  imports: [CommonModule, SidebarComponent, FormsModule],
  templateUrl: './settings.component.html',
  styleUrls: ['./settings.component.css']
})
export class SettingsComponent implements OnInit {
  private readonly settingsApi = inject(SettingsApiService);
  private readonly router = inject(Router);

  activeTab: 'profile' | 'system' | 'security' | 'notifications' = 'profile';

  loading = false;
  loadError = '';

  profile = {
    fullName: '',
    email: '',
    institution: '',
    role: '',
  };

  /** Slider 50–99 → Mongo `similarityThreshold` as 0.50–0.99 */
  similarityPct = 75;
  /** Mongoose Setting.frameSamplingRate */
  frameSamplingRate = 30;

  notifs: Record<NotifKey, boolean> = {
    email: true,
    desktop: true,
    sms: false,
    highConf: true,
    noMatch: true,
    weekly: false,
  };

  notificationItems: { key: NotifKey; label: string; sub: string }[] = [
    { key: 'email', label: 'Email Notifications', sub: 'Receive results via email' },
    { key: 'desktop', label: 'Desktop Push Alerts', sub: 'Browser push notifications' },
    { key: 'sms', label: 'SMS Alerts', sub: 'Text message for critical events' },
    { key: 'highConf', label: 'High-Confidence Match', sub: 'Notify on matches ≥ 95%' },
    { key: 'noMatch', label: 'No Match Found', sub: 'Alert when identification fails' },
    { key: 'weekly', label: 'Weekly Summary Report', sub: 'Email digest every Monday' },
  ];

  security = {
    twoFactor: true,
    sessionTimeout: '30',
    ipWhitelist: '192.168.1.0/24\n10.0.0.0/8',
  };

  tabs = [
    { key: 'profile', label: 'Profile' },
    { key: 'system', label: 'System' },
    { key: 'security', label: 'Security' },
    { key: 'notifications', label: 'Notifications' },
  ] as const;

  saved = false;
  saveError = '';

  ngOnInit() {
    if (!localStorage.getItem('accessToken')) {
      this.loadError = 'Sign in to sync settings with the API.';
      return;
    }
    this.loading = true;
    forkJoin({
      profile: this.settingsApi.getProfile(),
      model: this.settingsApi.getModelConfig(),
    }).subscribe({
      next: ({ profile, model }) => {
        this.loading = false;
        if (profile.success && profile.data) {
          const d = profile.data;
          this.profile = {
            fullName: d.fullName,
            email: d.email,
            institution: d.institution ?? '',
            role: d.role,
          };
        }
        if (model.success && model.data) {
          const m = model.data;
          this.similarityPct = Math.round(m.similarityThreshold * 100);
          this.frameSamplingRate = m.frameSamplingRate;
        }
      },
      error: (err: HttpErrorResponse) => {
        this.loading = false;
        const body = err.error as { error?: string };
        this.loadError =
          typeof body?.error === 'string' ? body.error : err.message || 'Failed to load settings.';
        if (err.status === 401) {
          this.router.navigate(['/login']);
        }
      },
    });
  }

  setTab(t: typeof this.activeTab) {
    this.activeTab = t;
    this.saveError = '';
  }

  save() {
    this.saveError = '';
    if (!localStorage.getItem('accessToken')) {
      this.router.navigate(['/login']);
      return;
    }

    if (this.activeTab === 'profile') {
      this.settingsApi
        .patchProfile({
          fullName: this.profile.fullName.trim(),
          institution: this.profile.institution.trim(),
        })
        .subscribe({
          next: (res) => {
            if (res.success && res.data) {
              this.profile.fullName = res.data.fullName;
              this.profile.institution = res.data.institution ?? '';
              this.flashSaved();
            }
          },
          error: (err: HttpErrorResponse) => this.handleSaveErr(err),
        });
      return;
    }

    if (this.activeTab === 'system') {
      const similarityThreshold = Math.min(0.99, Math.max(0.5, this.similarityPct / 100));
      const frameSamplingRate = Math.max(1, Math.round(this.frameSamplingRate));
      this.settingsApi
        .patchModel({
          similarityThreshold,
          frameSamplingRate,
        })
        .subscribe({
          next: (res) => {
            if (res.success && res.data) {
              this.similarityPct = Math.round(res.data.similarityThreshold * 100);
              this.frameSamplingRate = res.data.frameSamplingRate;
              this.flashSaved();
            }
          },
          error: (err: HttpErrorResponse) => this.handleSaveErr(err),
        });
      return;
    }

    this.flashSaved();
  }

  private handleSaveErr(err: HttpErrorResponse) {
    const body = err.error as { error?: string };
    const msg =
      typeof body?.error === 'string' ? body.error : err.message || 'Save failed.';
    this.saveError = msg;
    if (err.status === 401) {
      this.router.navigate(['/login']);
    }
  }

  private flashSaved() {
    this.saved = true;
    setTimeout(() => (this.saved = false), 2000);
  }

  /** Display label for USER / ADMIN / … */
  roleDisplay(): string {
    const r = this.profile.role;
    const map: Record<string, string> = {
      USER: 'User',
      ADMIN: 'Admin',
      RESEARCHER: 'Researcher',
      SECURITY_OFFICER: 'Security Officer',
    };
    return map[r] ?? r ?? '—';
  }
}
