
import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';

@Component({
  selector: 'app-settings',
  standalone: true,
  imports: [RouterLink],
  template: `
    <div class="page-head">
      <div>
        <h1>Settings</h1>
        <p>Manage portal settings and access.</p>
      </div>
    </div>

    <a class="settings-card" routerLink="/admin/settings/users">
      <div class="icon">♙</div>

      <div class="details">
        <h2>User Management</h2>
        <p>Manage users, roles, invitations, and client access.</p>
      </div>

      <span class="arrow">›</span>
    </a>
  `,
  styles: [`
    .settings-card {
      display: flex; align-items: center; gap: 18px; max-width: 720px; padding: 22px 24px;
      background: #fff; border: 1px solid var(--border); border-radius: var(--radius);
      text-decoration: none; color: inherit; cursor: pointer; box-shadow: var(--shadow);
      transition: border-color .18s ease, box-shadow .18s ease, transform .18s ease;
    }
    .settings-card:hover {
      border-color: color-mix(in srgb, var(--primary) 35%, var(--border));
      box-shadow: var(--shadow-md); transform: translateY(-2px); color: inherit;
    }
    .icon {
      display: flex; align-items: center; justify-content: center; width: 48px; height: 48px; flex-shrink: 0;
      border-radius: 12px; background: linear-gradient(135deg, var(--primary-soft), color-mix(in srgb, var(--primary) 18%, #fff));
      color: var(--primary); font-size: 24px; box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--primary) 15%, #fff);
    }
    .details { flex: 1; min-width: 0; }
    .details h2 { margin: 0 0 4px; font-size: 16px; font-weight: 650; color: var(--text); }
    .details p { margin: 0; color: var(--muted); line-height: 1.5; }
    .arrow {
      display: grid; place-items: center; width: 34px; height: 34px; border-radius: 50%;
      font-size: 22px; line-height: 1; color: var(--muted); background: var(--surface-2);
      transition: transform .18s ease, color .18s ease, background .18s ease;
    }
    .settings-card:hover .arrow { transform: translateX(3px); color: var(--primary); background: var(--primary-soft); }
  `],
})
export class SettingsComponent {}
