import { Component, inject, OnInit } from '@angular/core';
import { DatePipe } from '@angular/common';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { SiteCandidateService, OnboardingCandidateView } from '../../../core/services/site-candidate.service';
import { siteSlug } from '../../../core/services/site-hiring.service';

@Component({
  selector: 'app-site-onboarding',
  standalone: true,
  imports: [DatePipe, RouterLink],
  styles: `
    .page-head {
      display: flex; justify-content: space-between; align-items: center;
      margin-bottom: 28px; flex-wrap: wrap; gap: 12px;
    }

    h1 { margin: 0; font-size: clamp(22px, 2vw, 27px); font-weight: 700; letter-spacing: -.03em; }
    .muted { color: var(--muted); font-size: 14.5px; }

    .table-wrap {
      overflow-x: auto; background: #fff; border: 1px solid var(--border);
      border-radius: var(--radius); box-shadow: var(--shadow);
    }

    table { width: 100%; border-collapse: collapse; min-width: 650px; }

    th, td { padding: 14px 18px; text-align: left; border-bottom: 1px solid #eef1f5; font-size: 14px; }
    tbody tr:last-child td { border-bottom: 0; }
    tbody tr { transition: background .14s ease; }
    tbody tr:hover { background: color-mix(in srgb, var(--primary) 3%, #fff); }

    th {
      padding-top: 11px; padding-bottom: 11px; background: var(--surface-2); color: var(--muted);
      font-size: 11.5px; font-weight: 600; letter-spacing: .04em; text-transform: uppercase;
      white-space: nowrap; border-bottom-color: var(--border);
    }

    a { color: var(--primary); text-decoration: none; font-weight: 600; }
    a:hover { text-decoration: underline; text-underline-offset: 3px; }

    .status {
      display: inline-flex; align-items: center; gap: 6px; padding: 2px 10px 2px 8px; border-radius: 999px;
      background: var(--success-soft); color: #067647; box-shadow: inset 0 0 0 1px #abefc6;
      font-size: 12px; font-weight: 600; line-height: 20px;
    }
    .status::before { content: ''; width: 6px; height: 6px; border-radius: 50%; background: currentColor; }

    .message { padding: 48px 24px; text-align: center; color: var(--muted); }
  `,
  template: `
    <div class="page-head">
      <div>
        <h1>Onboarding</h1>
        <p class="muted">Candidates who have completed pre-onboarding approval.</p>
      </div>
    </div>

    @if (loading) {
      <div class="message">Loading candidates...</div>
    } @else if (error) {
      <div class="message">{{ error }}</div>
    } @else if (candidates.length === 0) {
      <div class="message">No completed onboarding candidates found.</div>
    } @else {
      <div class="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Candidate</th>
              <th>Email</th>
              <th>Phone</th>
              <th>Requirement ID</th>
              <th>Status</th>
              <th>Case Created</th>
            </tr>
          </thead>
          <tbody>
            @for (candidate of candidates; track candidate.candidateId) {
              <tr>
                <td>
                  <a [routerLink]="[
                    '/app', slug, 'manage', 'candidates', candidate.candidateId
                  ]">
                    {{ candidate.fullName }}
                  </a>
                </td>
                <td>{{ candidate.email }}</td>
                <td>{{ candidate.phone || '-' }}</td>
                <td>{{ candidate.requirementId }}</td>
                <td><span class="status">Completed</span></td>
                <td>{{ candidate.caseCreatedAt | date:'dd MMM yyyy' }}</td>
              </tr>
            }
          </tbody>
        </table>
      </div>
    }
  `,
})
export class SiteOnboardingComponent implements OnInit {
  private route = inject(ActivatedRoute);
  private candidateService = inject(SiteCandidateService);

  slug = siteSlug(this.route);
  candidates: OnboardingCandidateView[] = [];
  loading = true;
  error = '';

  ngOnInit(): void {
    this.candidateService.forSite(this.slug).getOnboardingCandidates().subscribe({
      next: (result) => {
        this.candidates = result;
        this.loading = false;
      },
      error: () => {
        this.error = 'Unable to load onboarding candidates. Please try again.';
        this.loading = false;
      },
    });
  }
}
