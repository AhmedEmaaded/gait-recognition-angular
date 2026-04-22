import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { SidebarComponent } from '../../shared/sidebar/sidebar.component';
import { FormsModule } from '@angular/forms';
import { SubjectsApiService, SubjectDto } from '../../core/services/subjects-api.service';

interface Subject {
  id: string; name: string; age: number; gender: 'Male' | 'Female';
  status: 'Enrolled' | 'Pending'; accuracy: number;
  videos: number; lastSeen: string;
}

@Component({
  selector: 'app-gait-profile',
  standalone: true,
  imports: [CommonModule, SidebarComponent, FormsModule],
  templateUrl: './gait-profile.component.html',
  styleUrls: ['./gait-profile.component.css']
})
export class GaitProfileComponent {
  private readonly subjectsApi = inject(SubjectsApiService);

  search = '';
  selected: Subject | null = null;

  showNewProfile = false;
  creating = false;
  createError = '';
  newProfile: { name: string; age: number | null; gender: 'Male' | 'Female' } = {
    name: '',
    age: null,
    gender: 'Male',
  };

  subjects: Subject[] = [];

  parts = [
    { name: 'Head',  sub: 'Region 1', pct: 94 },
    { name: 'Torso', sub: 'Region 2', pct: 89 },
    { name: 'Waist', sub: 'Region 3', pct: 82 },
    { name: 'Thigh', sub: 'Region 4', pct: 91 },
    { name: 'Leg',   sub: 'Region 5', pct: 87 },
  ];

  get filtered(): Subject[] {
    const q = this.search.toLowerCase();
    return this.subjects.filter(s =>
      s.id.toLowerCase().includes(q) || s.name.toLowerCase().includes(q)
    );
  }

  select(s: Subject) { this.selected = s; }

  openNewProfile() {
    this.createError = '';
    this.newProfile = { name: '', age: null, gender: 'Male' };
    this.showNewProfile = true;
  }

  closeNewProfile() {
    this.showNewProfile = false;
    this.creating = false;
    this.createError = '';
  }

  ngOnInit(): void {
    this.refreshSubjects();
  }

  private refreshSubjects() {
    this.subjectsApi.list().subscribe({
      next: (res) => {
        const list = Array.isArray(res.data) ? res.data : [];
        this.subjects = list.map(this.fromDto);
        this.selected = this.subjects[0] ?? null;
      },
      error: (err) => {
        const msg = err?.error?.error || err?.message || 'Failed to load subjects.';
        this.createError = msg;
      },
    });
  }

  private fromDto(dto: SubjectDto): Subject {
    return {
      id: dto._id,
      name: dto.name,
      age: dto.age,
      gender: dto.gender,
      status: dto.status,
      accuracy: dto.accuracy ?? 0,
      videos: dto.videos ?? 0,
      lastSeen: dto.lastSeen ?? 'Never',
    };
  }

  createProfile() {
    this.createError = '';
    const name = this.newProfile.name.trim();
    const age = this.newProfile.age;
    if (!name) {
      this.createError = 'Name is required.';
      return;
    }
    if (age === null || Number.isNaN(age) || age < 1) {
      this.createError = 'Age must be a valid number.';
      return;
    }

    this.creating = true;
    this.subjectsApi.create({ name, age, gender: this.newProfile.gender }).subscribe({
      next: (res) => {
        const created = this.fromDto(res.data);
        this.subjects = [created, ...this.subjects];
        this.selected = created;
        this.creating = false;
        this.showNewProfile = false;
      },
      error: (err) => {
        const msg = err?.error?.error || err?.message || 'Failed to create subject.';
        this.createError = msg;
        this.creating = false;
      },
    });
  }
}
