import { CommonModule } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { Component, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';

const API_URL = 'http://localhost:8080/api';

interface ClientOption {
  id: number;
  name: string;
  slug?: string;
}

type PortalRole =
  | 'ADMIN'
  | 'RECRUITER'
  | 'HIRING_MANAGER'
  | 'MANAGER'
  | 'HR_BP'
  | 'CLIENT_ADMIN';

interface RoleAssignment {
  id: number;
  email: string;
  role: PortalRole;
  clientId: number;
  hasAccount: boolean;
  assignedBy?: string;
}

@Component({
  selector: 'app-user-management',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="page-head">
      <div>
        <h1>User Management</h1>
        <p>Manage portal access and user invitations.</p>
      </div>
    </div>

    <section class="card user-management">
      <div class="section-head">
        <div>
          <h2>User Management</h2>
          <p>
            Assign a role to an email address. The same person can have a
            different role on each client. New users receive a link to set
            their own password.
          </p>
        </div>
      </div>

      <div class="notice" *ngIf="message" role="status">
        {{ message }}
      </div>

      <div class="error" *ngIf="error" role="alert">
        {{ error }}
      </div>

      <div class="form-grid">
        <label>
          <span>Client portal</span>
          <select
            [(ngModel)]="selectedClientId"
            (ngModelChange)="loadAssignments()"
            name="clientId"
          >
            <option [ngValue]="null">Select a client</option>
            <option
              *ngFor="let client of clients"
              [ngValue]="client.id"
            >
              {{ client.name }}
            </option>
          </select>
        </label>

        <label>
          <span>Email address</span>
          <input
            type="email"
            [(ngModel)]="email"
            name="email"
            placeholder="person@company.com"
            autocomplete="email"
          >
        </label>

        <label>
          <span>Role</span>
          <select [(ngModel)]="role" name="role">
            <option value="RECRUITER">Recruiter</option>
            <option value="HIRING_MANAGER">Hiring Manager</option>
            <option value="MANAGER">Manager</option>
            <option value="HR_BP">HR BP</option>
            <option value="CLIENT_ADMIN">Client Admin</option>
          </select>
        </label>

        <div class="form-action">
          <button
            type="button"
            class="btn primary"
            [disabled]="saving || !selectedClientId || !email.trim()"
            (click)="assignRole()"
          >
            {{ saving ? 'Sending…' : 'Assign role & invite' }}
          </button>
        </div>
      </div>

      <p class="hint">
        Admin accounts have access to all clients. Other roles are
        restricted by their assigned client and permitted recruitment stages.
      </p>
    </section>

    <section class="card assignments">
      <div class="section-head">
        <div>
          <h2>Assigned users</h2>
          <p>{{ selectedClientName }}</p>
        </div>

        <button
          type="button"
          class="btn"
          (click)="loadAssignments()"
          [disabled]="!selectedClientId || loading"
        >
          Refresh
        </button>
      </div>

      <div class="empty-state" *ngIf="!selectedClientId">
        Select a client to view its assigned users.
      </div>

      <div
        class="empty-state"
        *ngIf="selectedClientId && loading"
      >
        Loading users…
      </div>

      <div
        class="empty-state"
        *ngIf="selectedClientId && !loading && assignments.length === 0"
      >
        No role assignments for this client yet.
      </div>

      <div
        class="table-wrap"
        *ngIf="selectedClientId && !loading && assignments.length"
      >
        <table>
          <thead>
            <tr>
              <th>Email</th>
              <th>Role</th>
              <th>Account</th>
              <th>Action</th>
            </tr>
          </thead>

          <tbody>
            <tr *ngFor="let user of assignments">
              <td>{{ user.email }}</td>

              <td>{{ roleLabel(user.role) }}</td>

              <td>
                <span
                  class="status"
                  [class.active]="user.hasAccount"
                >
                  {{ user.hasAccount ? 'Active account' : 'Invitation pending' }}
                </span>
              </td>

              <td>
                <button
                  type="button"
                  class="btn danger"
                  [disabled]="deletingId === user.id"
                  (click)="deleteAssignment(user)"
                >
                  {{ deletingId === user.id ? 'Removing…' : 'Delete' }}
                </button>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </section>
  `,
  styles: [`
    .user-management,
    .assignments { padding: 26px; margin-bottom: 22px; }

    .section-head {
      display: flex; align-items: flex-start; justify-content: space-between; gap: 16px;
      margin-bottom: 22px; padding-bottom: 18px; border-bottom: 1px solid var(--border);
    }

    h2 { font-size: 17px; font-weight: 650; letter-spacing: -.015em; margin: 0 0 4px; color: var(--text); }
    p { margin: 0; color: var(--muted); line-height: 1.55; }
    .section-head p { max-width: 640px; }

    .form-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 18px 20px; }

    label { display: flex; flex-direction: column; gap: 7px; font-size: 13px; font-weight: 600; color: var(--text-2); }

    input,
    select {
      width: 100%; box-sizing: border-box; min-height: 42px; padding: 9px 13px;
      border: 1px solid var(--border-strong); border-radius: 10px; background: #fff;
      font: inherit; font-weight: 400; color: var(--text); box-shadow: var(--shadow-xs);
      transition: border-color .16s ease, box-shadow .16s ease;
    }
    input::placeholder { color: var(--subtle); }
    input:hover, select:hover { border-color: #c3ccda; }
    input:focus, select:focus { outline: none; border-color: var(--primary); box-shadow: 0 0 0 4px var(--ring); }
    select {
      appearance: none; padding-right: 38px; cursor: pointer;
      background: #fff url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='16' height='16' fill='none' stroke='%23667085' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='m4 6 4 4 4-4'/%3E%3C/svg%3E") no-repeat right 12px center;
    }

    .form-action { display: flex; align-items: flex-end; }
    .form-action .btn { min-height: 42px; }

    .hint {
      font-size: 12.5px; margin-top: 18px; padding: 10px 14px; border-radius: 10px;
      background: var(--surface-2); border: 1px solid var(--border);
    }

    .notice,
    .error {
      padding: 11px 14px; border: 1px solid; border-left-width: 4px; border-radius: 10px;
      margin-bottom: 18px; font-size: 13.5px; font-weight: 400;
    }
    .notice { background: var(--success-soft); border-color: #abefc6; border-left-color: var(--success); color: #085d3a; }
    .error { background: var(--danger-soft); border-color: #fecdca; border-left-color: var(--danger); color: #a8182a; }

    .empty-state {
      padding: 32px 16px; color: var(--muted); font-size: 14px; text-align: center;
      border: 1px dashed var(--border-strong); border-radius: 12px; background: var(--surface-2);
    }

    .table-wrap { overflow: auto; border: 1px solid var(--border); border-radius: 12px; }
    table { width: 100%; border-collapse: collapse; font-size: 13.5px; }
    th, td { text-align: left; padding: 12px 16px; border-bottom: 1px solid #eef1f5; }
    tbody tr:last-child td { border-bottom: 0; }
    tbody tr { transition: background .14s ease; }
    tbody tr:hover { background: color-mix(in srgb, var(--primary) 3%, #fff); }
    th {
      background: var(--surface-2); color: var(--muted); font-size: 11.5px; font-weight: 600;
      letter-spacing: .04em; text-transform: uppercase; white-space: nowrap; border-bottom-color: var(--border);
    }
    td:first-child { color: var(--text); font-weight: 500; }

    .status {
      display: inline-flex; align-items: center; gap: 6px; border-radius: 999px; padding: 2px 10px 2px 8px;
      background: #fffaeb; color: #b54708; box-shadow: inset 0 0 0 1px #fedf89;
      font-size: 12px; font-weight: 600; line-height: 20px; white-space: nowrap;
    }
    .status::before { content: ''; width: 6px; height: 6px; border-radius: 50%; background: currentColor; }
    .status.active { background: var(--success-soft); color: #067647; box-shadow: inset 0 0 0 1px #abefc6; }

    @media (max-width: 700px) {
      .form-grid { grid-template-columns: 1fr; }
      .user-management, .assignments { padding: 18px; }
      .section-head { flex-direction: column; }
    }
  `],
})
export class UserManagementComponent {
  private http = inject(HttpClient);

  clients: ClientOption[] = [];
  assignments: RoleAssignment[] = [];

  selectedClientId: number | null = null;
  email = '';
  role: PortalRole = 'RECRUITER';

  loading = false;
  saving = false;
  deletingId: number | null = null;

  message = '';
  error = '';

  constructor() {
    this.http.get<ClientOption[]>(`${API_URL}/clients`).subscribe({
      next: clients => {
        this.clients = clients;
      },
      error: () => {
        this.error =
          'Could not load clients. Please refresh or sign in again.';
      },
    });
  }

  get selectedClientName(): string {
    return (
      this.clients.find(c => c.id === this.selectedClientId)?.name ??
      'Select a client to manage access'
    );
  }

  loadAssignments(): void {
    this.message = '';
    this.error = '';
    this.assignments = [];

    if (!this.selectedClientId) return;

    this.loading = true;

    this.http
      .get<RoleAssignment[]>(
        `${API_URL}/clients/${this.selectedClientId}/roles`
      )
      .subscribe({
        next: rows => {
          this.assignments = rows;
          this.loading = false;
        },
        error: () => {
          this.error = 'Could not load assigned users.';
          this.loading = false;
        },
      });
  }

  assignRole(): void {
    if (!this.selectedClientId || !this.email.trim()) return;

    this.saving = true;
    this.message = '';
    this.error = '';

    this.http
      .post<RoleAssignment>(
        `${API_URL}/clients/${this.selectedClientId}/roles`,
        {
          email: this.email.trim(),
          role: this.role,
        }
      )
      .subscribe({
        next: () => {
          this.email = '';
          this.saving = false;
          // loadAssignments() clears message and error, so the message is set after it
          this.loadAssignments();
          this.message =
            'Role assigned. New users receive an invitation to set their password; existing users receive an access notification.';
        },
        error: err => {
          this.error =
            err?.error?.message ||
            err?.error?.error ||
            'Could not assign this role. Check the email, client and email-server settings.';
          this.saving = false;
        },
      });
  }

  deleteAssignment(user: RoleAssignment): void {
    if (!this.selectedClientId) return;

    if (
      !confirm(
        `Remove ${user.email} (${this.roleLabel(user.role)}) from ${this.selectedClientName}?`
      )
    ) {
      return;
    }

    const removedEmail = user.email;
    this.deletingId = user.id;
    this.message = '';
    this.error = '';

    this.http
      .delete<void>(
        `${API_URL}/clients/${this.selectedClientId}/roles/${user.id}`
      )
      .subscribe({
        next: () => {
          this.deletingId = null;
          // loadAssignments() clears message and error, so the message is set after it
          this.loadAssignments();
          this.message = `${removedEmail} has been removed from this client.`;
        },
        error: err => {
          this.error =
            err?.error?.message ||
            err?.error?.error ||
            'Could not remove this user.';
          this.deletingId = null;
        },
      });
  }

  roleLabel(role: PortalRole): string {
    return ({
      ADMIN: 'Admin',
      RECRUITER: 'Recruiter',
      HIRING_MANAGER: 'Hiring Manager',
      MANAGER: 'Manager',
      HR_BP: 'HR BP',
      CLIENT_ADMIN: 'Client Admin',
    } as Record<PortalRole, string>)[role];
  }
}