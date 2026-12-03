import { Component, ElementRef, HostListener, OnDestroy, inject } from '@angular/core';
import { DatePipe } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { RouterLink } from '@angular/router';
import { Observable } from 'rxjs';
import { ClientConfiguration } from '../../../core/models/client-configuration.model';
import { AuthService } from '../../../core/services/auth.service';
import { ClientConfigurationService } from '../../../core/services/client-configuration.service';
import { StatusBadgeComponent } from '../../../shared/components/status-badge/status-badge.component';

type DialogKind = 'delete' | 'freeze' | 'unfreeze';

@Component({
  selector: 'app-clients',
  imports: [RouterLink, DatePipe, StatusBadgeComponent],
  templateUrl: './clients.component.html',
  styles: `
    .actions { display: flex; flex-wrap: nowrap; align-items: center; justify-content: flex-end; gap: 8px; }
    .icon-btn { width: 32px; padding: 0; color: var(--muted); }
    .icon-btn svg { width: 16px; height: 16px; fill: none; stroke: currentColor; stroke-width: 1.9; stroke-linecap: round; stroke-linejoin: round; transition: transform .25s ease; }
    .icon-btn:hover svg, .icon-btn.open svg { transform: rotate(45deg); }
    .icon-btn.open { border-color: var(--primary); background: var(--primary-soft); color: var(--primary); }
    th:last-child { text-align: right; }
    .table th, .table td { padding-left: 14px; padding-right: 14px; }
    .table th:first-child, .table td:first-child { padding-left: 20px; }
    .table th:last-child, .table td:last-child { padding-right: 20px; }
    td:nth-child(6) { white-space: nowrap; }
    .notice { margin-bottom: 16px; }
    .menu {
      position: fixed; z-index: 1000; min-width: 190px; padding: 6px; background: #fff;
      border: 1px solid var(--border); border-radius: 11px; box-shadow: var(--shadow-md);
      display: flex; flex-direction: column; gap: 2px;
    }
    .menu a, .menu button {
      display: block; width: 100%; text-align: left; padding: 9px 12px; border: 0; border-radius: 8px;
      background: transparent; color: var(--text); font: inherit; font-size: 13px; font-weight: 550; cursor: pointer; text-decoration: none;
    }
    .menu a:hover, .menu button:hover, .menu a:focus-visible, .menu button:focus-visible { background: #f1f4fa; outline: none; }
    .menu .danger { color: #b91c1c; }
    .menu .danger:hover, .menu .danger:focus-visible { background: #fee2e2; }
    .backdrop {
      position: fixed; inset: 0; z-index: 1100; background: rgba(15, 23, 42, 0.5);
      display: flex; align-items: center; justify-content: center; padding: 16px; backdrop-filter: blur(3px);
    }
    .dialog { width: 100%; max-width: 460px; background: #fff; border: 1px solid var(--border); border-radius: 16px; padding: 26px; box-shadow: 0 24px 64px rgba(15, 23, 42, .24); }
    .dialog h2 { margin: 0 0 8px; font-size: 18px; }
    .dialog p { margin: 0 0 12px; color: var(--muted); line-height: 1.6; }
    .dialog .buttons { display: flex; justify-content: flex-end; flex-wrap: wrap; gap: 10px; margin-top: 18px; }
  `,
})
export class ClientsComponent implements OnDestroy {
  private service = inject(ClientConfigurationService);
  private host = inject(ElementRef<HTMLElement>);

  /** Only the admin manages client portals. Everyone else just looks. */
  canManage = inject(AuthService).hasRole(['ADMIN']);

  clients: ClientConfiguration[] = [];
  loading = true;
  loadError = false;

  /** Success or error message shown above the table. */
  notice: { type: 'success' | 'error'; text: string } | null = null;

  /** The Settings menu: which client it is open for, and where to draw it. */
  menuFor: ClientConfiguration | null = null;
  menuPos = { top: 0, right: 0 };

  /** The confirmation dialog (delete, freeze or unfreeze). */
  dialog: { kind: DialogKind; client: ClientConfiguration } | null = null;
  busy = false;
  dialogError = '';

  private closeOnScroll = () => this.closeMenu();

  constructor() {
    this.load();
    // The page scrolls inside its own container, so listen for scrolling anywhere (capture phase).
    window.addEventListener('scroll', this.closeOnScroll, true);
  }

  ngOnDestroy() {
    window.removeEventListener('scroll', this.closeOnScroll, true);
  }

  load() {
    this.loading = true;
    this.loadError = false;
    this.service.getClients().subscribe({
      next: (list) => { this.clients = list; this.loading = false; }, // backend already sorts newest first
      error: () => { this.loading = false; this.loadError = true; },
    });
  }

  // ---------------------------------------------------------------- Settings menu

  toggleMenu(event: MouseEvent, c: ClientConfiguration) {
    event.stopPropagation(); // so the click-outside handler below does not close it straight away
    if (this.menuFor?.id === c.id) { this.closeMenu(); return; }
    const rect = (event.currentTarget as HTMLElement).getBoundingClientRect();
    this.menuPos = { top: rect.bottom + 6, right: Math.max(window.innerWidth - rect.right, 8) };
    this.menuFor = c;
  }

  closeMenu() {
    this.menuFor = null;
  }

  @HostListener('document:click', ['$event'])
  onDocumentClick(event: Event) {
    // A click anywhere outside the menu closes it. (Clicks on menu items close it themselves.)
    const menu = (this.host.nativeElement as HTMLElement).querySelector('.menu');
    if (this.menuFor && menu && !menu.contains(event.target as Node)) this.closeMenu();
  }

  @HostListener('document:keydown.escape')
  onEscape() {
    if (this.dialog && !this.busy) this.cancelDialog();
    this.closeMenu();
  }

  @HostListener('window:resize')
  onResize() {
    this.closeMenu();
  }

  // ---------------------------------------------------------------- Delete / Freeze / Unfreeze dialog

  ask(kind: DialogKind, c: ClientConfiguration) {
    this.closeMenu();
    this.notice = null;
    this.dialogError = '';
    this.dialog = { kind, client: c };
  }

  cancelDialog() {
    if (this.busy) return;
    this.dialog = null;
    this.dialogError = '';
  }

  get dialogTitle(): string {
    if (!this.dialog) return '';
    const name = this.dialog.client.clientName;
    return { delete: `Delete "${name}"?`, freeze: `Freeze "${name}"?`, unfreeze: `Unfreeze "${name}"?` }[this.dialog.kind];
  }

  get dialogText(): string {
    if (!this.dialog) return '';
    return {
      delete: 'This also permanently deletes its hiring managers, job requirements, candidates and resumes. This cannot be undone.',
      freeze: 'A frozen client portal keeps all its data, but takes no new applications and its candidates cannot be changed until you unfreeze it. Other client portals are not affected.',
      unfreeze: 'The client portal will accept applications and changes again.',
    }[this.dialog.kind];
  }

  get dialogButton(): string {
    if (!this.dialog) return '';
    const label = { delete: 'Delete', freeze: 'Freeze', unfreeze: 'Unfreeze' }[this.dialog.kind];
    const busyLabel = { delete: 'Deleting…', freeze: 'Freezing…', unfreeze: 'Unfreezing…' }[this.dialog.kind];
    return this.busy ? busyLabel : label;
  }

  confirm() {
    const d = this.dialog;
    if (!d || this.busy) return;
    const name = d.client.clientName;
    const call: Observable<unknown> =
      d.kind === 'delete' ? this.service.deleteClient(d.client.id)
      : d.kind === 'freeze' ? this.service.freezeClient(d.client.id)
      : this.service.unfreezeClient(d.client.id);
    const done = { delete: 'was deleted.', freeze: 'was frozen.', unfreeze: 'was unfrozen.' }[d.kind];

    this.busy = true;
    this.dialogError = '';
    call.subscribe({
      next: () => {
        this.busy = false;
        this.dialog = null;
        this.notice = { type: 'success', text: `"${name}" ${done}` };
        this.load();
      },
      error: (e: HttpErrorResponse) => {
        this.busy = false;
        this.dialogError = e.status === 403
          ? 'Only an admin can do this.'
          : e.error?.message ?? 'Something went wrong. Please try again.';
      },
    });
  }
}
