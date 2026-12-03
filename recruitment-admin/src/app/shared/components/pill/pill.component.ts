import { Component, Input } from '@angular/core';

/** Small coloured label for hiring statuses, priorities and so on. */
@Component({
  selector: 'app-pill',
  template: `<span class="pill" [class]="tone">{{ label }}</span>`,
  styles: `
    .pill {
      display: inline-flex; align-items: center; gap: 6px; padding: 2px 10px 2px 8px; border-radius: 999px;
      font-size: 12px; font-weight: 600; line-height: 20px; white-space: nowrap;
      background: #f2f4f7; color: #344054; box-shadow: inset 0 0 0 1px rgba(16, 24, 40, .08);
    }
    .pill::before { content: ''; width: 6px; height: 6px; border-radius: 50%; background: currentColor; opacity: .85; }
    .green { background: #ecfdf3; color: #067647; box-shadow: inset 0 0 0 1px #abefc6; }
    .amber { background: #fffaeb; color: #b54708; box-shadow: inset 0 0 0 1px #fedf89; }
    .red { background: #fef3f2; color: #b42318; box-shadow: inset 0 0 0 1px #fecdca; }
    .grey { background: #f2f4f7; color: #475467; box-shadow: inset 0 0 0 1px #e4e7ec; }
    .blue { background: #eff8ff; color: #175cd3; box-shadow: inset 0 0 0 1px #b2ddff; }
  `,
})
export class PillComponent {
  @Input({ required: true }) label = '';

  get tone(): string {
    switch (this.label) {
      case 'Open': case 'Active': case 'Approved': case 'Completed': case 'Proceeded': return 'green';
      case 'On Hold': case 'Medium': case 'Pending': return 'amber';
      case 'Critical': case 'Rejected': return 'red';
      case 'High': case 'Current': return 'blue';
      default: return 'grey'; // Closed, Inactive, Low
    }
  }
}
