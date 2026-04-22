import { Component, ElementRef, inject, ViewChild } from '@angular/core';
import { CommonModule } from '@angular/common';
import { SidebarComponent } from '../../shared/sidebar/sidebar.component';
import { HttpErrorResponse } from '@angular/common/http';
import { ModelApiService } from '../../core/services/model-api.service';
import { GaitApiService } from '../../core/services/gait-api.service';
import { AnalysisApiService, AnalysisDto } from '../../core/services/analysis-api.service';

type State = 'idle' | 'processing' | 'done';

@Component({
  selector: 'app-upload-video',
  standalone: true,
  imports: [CommonModule, SidebarComponent],
  templateUrl: './upload-video.component.html',
  styleUrls: ['./upload-video.component.css']
})
export class UploadVideoComponent {
  private readonly modelApi = inject(ModelApiService);
  private readonly gaitApi = inject(GaitApiService);
  private readonly analysisApi = inject(AnalysisApiService);

  @ViewChild('videoEl') videoEl!: ElementRef<HTMLVideoElement>;
  @ViewChild('fileInput') fileInput!: ElementRef<HTMLInputElement>;

  mode: 'upload' | 'camera' = 'upload';
  dragging = false;
  file: File | null = null;
  state: State = 'idle';
  progress = 0;
  currentStep = -1;
  cameraActive = false;
  private interval: ReturnType<typeof setInterval> | null = null;

  aiSteps = [
    { label: 'Silhouette Extraction', desc: 'Background subtraction and foreground detection' },
    { label: 'GEI Generation', desc: 'Temporal averaging of gait cycle silhouettes' },
    { label: 'Feature Extraction', desc: 'Part-based CNN feature vector computation' },
    { label: 'Biometric Matching', desc: 'Cosine similarity against enrolled profiles' },
  ];

  result: { subject: string; similarity: number | null; condition: string; angle: string } = {
    subject: '—',
    similarity: null,
    condition: 'Normal',
    angle: '90°',
  };
  modelFeatureLen: number | null = null;
  modelError = '';
  uploadError = '';
  analysisError = '';

  stepDone(i: number) { return this.currentStep > i; }
  stepActive(i: number) { return this.currentStep === i; }

  onDragOver(e: DragEvent) { e.preventDefault(); this.dragging = true; }
  onDragLeave() { this.dragging = false; }
  onDrop(e: DragEvent) {
    e.preventDefault(); this.dragging = false;
    const f = e.dataTransfer?.files[0];
    if (f && (f.type.startsWith('video/') || f.type.startsWith('image/'))) this.setFile(f);
  }
  onFileChange(e: Event) {
    const f = (e.target as HTMLInputElement).files?.[0];
    if (f) this.setFile(f);
  }
  setFile(f: File) {
    this.file = f;
    this.state = 'idle';
    this.progress = 0;
    this.currentStep = -1;
    this.modelFeatureLen = null;
    this.modelError = '';
    this.uploadError = '';
    this.analysisError = '';
    this.result = { subject: '—', similarity: null, condition: 'Normal', angle: '90°' };
  }

  startProcessing() {
    if (this.file?.type.startsWith('image/')) {
      this.runModelOnImage();
      return;
    }
    if (this.file?.type.startsWith('video/')) {
      this.uploadVideoToBackend();
      return;
    }
  }

  private uploadVideoToBackend() {
    if (!this.file) return;
    this.uploadError = '';
    this.analysisError = '';
    this.state = 'processing';
    this.progress = 10;
    this.currentStep = 0;

    this.gaitApi.uploadVideo(this.file, { condition: 'normal', description: '' }).subscribe({
      next: (res) => {
        const profileId = res?.data?._id;
        if (!profileId) {
          this.progress = 100;
          this.currentStep = 4;
          this.state = 'done';
          return;
        }

        // Per API documentation: upload and analysis are separate.
        // Start analysis explicitly, then poll by analysis id until completion.
        this.currentStep = 1;
        this.progress = Math.max(this.progress, 25);
        this.analysisApi.run(profileId).subscribe({
          next: (runRes) => {
            const analysisId = runRes?.data?._id;
            if (!analysisId) {
              this.analysisError = 'Analysis did not return an id.';
              this.progress = 100;
              this.currentStep = 4;
              this.state = 'done';
              return;
            }
            this.pollForAnalysisById(analysisId, profileId);
          },
          error: (err: HttpErrorResponse) => {
            const msg = err?.error?.error || err?.message || 'Failed to start analysis.';
            this.analysisError = msg;
            this.progress = 100;
            this.currentStep = 4;
            this.state = 'done';
          },
        });
      },
      error: (err: HttpErrorResponse) => {
        const body = err.error as { error?: string; details?: unknown };
        this.uploadError =
          typeof body?.error === 'string'
            ? body.error
            : err.message || 'Video upload failed.';
        this.state = 'idle';
        this.progress = 0;
        this.currentStep = -1;
      },
    });
  }

  private pollForAnalysisById(analysisId: string, profileId: string) {
    const startedAt = Date.now();
    const timeoutMs = 60_000;

    const tick = () => {
      this.analysisApi.getById(analysisId).subscribe({
        next: (res) => {
          const a = res?.data;
          if (!a) {
            this.analysisError = 'Analysis response missing data.';
            this.progress = 100;
            this.currentStep = 4;
            this.state = 'done';
            return;
          }

          if (a.status === 'completed') {
            const score = typeof a.confidence_score === 'number' ? a.confidence_score : 0;
            this.result = {
              ...this.result,
              subject: a.result?.gait_pattern ? String(a.result.gait_pattern) : profileId.slice(0, 8),
              similarity: Math.round(score * 10) / 10,
            };
            this.progress = 100;
            this.currentStep = 4;
            this.state = 'done';
            return;
          }

          if (a.status === 'failed') {
            this.analysisError = 'Analysis failed on the server (check backend logs).';
            this.progress = 100;
            this.currentStep = 4;
            this.state = 'done';
            return;
          }

          // still processing/pending
          this.currentStep = 3;
          this.progress = Math.max(this.progress, 65);
          if (Date.now() - startedAt > timeoutMs) {
            this.analysisError = 'Timed out waiting for analysis result.';
            this.progress = 100;
            this.currentStep = 4;
            this.state = 'done';
            return;
          }
          setTimeout(tick, 1500);
        },
        error: (err: HttpErrorResponse) => {
          const msg = err?.error?.error || err?.message || 'Failed to fetch analysis status.';
          this.analysisError = msg;
          this.progress = 100;
          this.currentStep = 4;
          this.state = 'done';
        },
      });
    };

    // start polling quickly
    this.currentStep = 2;
    this.progress = Math.max(this.progress, 25);
    tick();
  }

  private runModelOnImage() {
    if (!this.file) return;
    this.state = 'processing';
    this.progress = 25;
    this.currentStep = 2;
    this.modelError = '';
    this.analysisError = '';
    // Image mode: we don't have a similarity score unless we implement matching against enrolled profiles.
    this.result = { ...this.result, subject: '—', similarity: null };

    this.modelApi.predictImage(this.file).subscribe({
      next: (res) => {
        const vec = res.data?.feature_vector?.[0] ?? null;
        this.modelFeatureLen = Array.isArray(vec) ? vec.length : null;
        this.state = 'done';
        this.progress = 100;
        this.currentStep = 4;
      },
      error: (err: HttpErrorResponse) => {
        const body = err.error as { error?: string };
        this.modelError =
          typeof body?.error === 'string' ? body.error : err.message || 'Model request failed.';
        this.state = 'idle';
        this.progress = 0;
        this.currentStep = -1;
      },
    });
  }

  async startCamera() {
    this.mode = 'camera';
    this.cameraActive = false;
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: true });
      this.cameraActive = true;
      setTimeout(() => {
        if (this.videoEl?.nativeElement) {
          this.videoEl.nativeElement.srcObject = stream;
        }
      }, 50);
    } catch { this.cameraActive = false; }
  }

  switchMode(m: 'upload' | 'camera') {
    this.mode = m;
    if (m === 'camera') this.startCamera();
  }

  fileSizeMB(): string { return this.file ? (this.file.size / 1024 / 1024).toFixed(2) : '0'; }
}
