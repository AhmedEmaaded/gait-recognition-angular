import { Component, inject, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { SidebarComponent } from '../../shared/sidebar/sidebar.component';
import { FormsModule } from '@angular/forms';
import { HttpErrorResponse } from '@angular/common/http';
import { AnalysisApiService, AnalysisDto } from '../../core/services/analysis-api.service';

interface Entry {
  id: string;
  subject: string;
  condition: string;
  accuracy: number;
  status: 'Identified' | 'No Match' | 'Processing';
  date: string;
  rawStatus: string;
}

@Component({
  selector: 'app-gallery',
  standalone: true,
  imports: [CommonModule, SidebarComponent, FormsModule],
  templateUrl: './gallery.component.html',
  styleUrls: ['./gallery.component.css']
})
export class GalleryComponent implements OnInit {
  private readonly analysisApi = inject(AnalysisApiService);

  search = '';
  filterStatus = 'All';
  filterCondition = 'All';
  viewMode: 'grid' | 'list' = 'grid';

  statuses = ['All', 'Identified', 'No Match', 'Processing'];
  conditions = ['All', 'Normal', 'Bag', 'Coat'];

  loading = false;
  loadError = '';
  entries: Entry[] = [];

  ngOnInit() {
    this.refresh();
  }

  refresh() {
    this.loading = true;
    this.loadError = '';
    this.analysisApi.listHistory({ page: 1, limit: 50 }).subscribe({
      next: (res) => {
        this.loading = false;
        const analyses = res.data?.analyses ?? [];
        this.entries = analyses.map((a) => this.toEntry(a));
      },
      error: (err: HttpErrorResponse) => {
        this.loading = false;
        const body = err.error as { error?: string };
        this.loadError =
          typeof body?.error === 'string' ? body.error : err.message || 'Failed to load gallery data.';
      },
    });
  }

  get filtered(): Entry[] {
    return this.entries.filter(e => {
      const q = this.search.toLowerCase();
      const matchQ = e.id.toLowerCase().includes(q) || e.subject.toLowerCase().includes(q);
      const matchS = this.filterStatus === 'All' || e.status === this.filterStatus;
      const matchC = this.filterCondition === 'All' || e.condition === this.filterCondition;
      return matchQ && matchS && matchC;
    });
  }

  badgeClass(status: string): string {
    const m: Record<string,string> = { 'Identified': 'badge-cyan', 'No Match': 'badge-red', 'Processing': 'badge-yellow' };
    return m[status] || 'badge-cyan';
  }

  private toEntry(a: AnalysisDto): Entry {
    const rawStatus = a.status ?? 'pending';
    const confidence = typeof a.confidence_score === 'number' ? a.confidence_score : 0;

    let status: Entry['status'] = 'Processing';
    if (rawStatus === 'completed') status = 'Identified';
    if (rawStatus === 'failed') status = 'No Match';
    if (rawStatus === 'processing' || rawStatus === 'pending') status = 'Processing';

    const conditionRaw = a.gait_profile_id?.condition ?? 'normal';
    const conditionMap: Record<string, string> = { normal: 'Normal', bag: 'Bag', coat: 'Coat' };
    const condition = conditionMap[conditionRaw] ?? 'Normal';

    const subject = a.result?.gait_pattern || a.gait_profile_id?.file_name || 'Unknown';

    const dateIso = a.completed_at || a.createdAt || '';
    const date = dateIso ? new Date(dateIso).toLocaleString() : '—';

    return {
      id: a._id,
      subject,
      condition,
      accuracy: Math.round(confidence * 10) / 10,
      status,
      date,
      rawStatus,
    };
  }
}
