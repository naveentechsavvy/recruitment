import { Component, Input } from '@angular/core';
import { ClientStatus } from '../../../core/models/client-configuration.model';

@Component({
  selector: 'app-status-badge',
  template: `<span class="badge" [class]="status.toLowerCase()">{{ status }}</span>@if (frozen) { <span class="badge frozen" title="Frozen: no new applications or changes until it is unfrozen">Frozen</span> }`,
  styles: [`
    .badge { display:inline-flex; align-items:center; gap:6px; padding:2px 10px 2px 8px; border-radius:999px; font-size:12px; font-weight:600; line-height:20px; white-space:nowrap; vertical-align:middle;
      background:#f2f4f7; color:#475467; box-shadow: inset 0 0 0 1px #e4e7ec; }
    .badge::before { content:''; width:6px; height:6px; border-radius:50%; background:currentColor; opacity:.85; }
    .draft { background:#fffaeb; color:#b54708; box-shadow: inset 0 0 0 1px #fedf89; }
    .ready { background:#eff8ff; color:#175cd3; box-shadow: inset 0 0 0 1px #b2ddff; }
    .active { background:#ecfdf3; color:#067647; box-shadow: inset 0 0 0 1px #abefc6; }
    .frozen { background:#f0f9ff; color:#026aa2; box-shadow: inset 0 0 0 1px #b9e6fe; margin-left:6px; }
  `],
})
export class StatusBadgeComponent {
  @Input({ required: true }) status!: ClientStatus;
  /** When true, a "Frozen" badge is shown next to the status. */
  @Input() frozen = false;
}
