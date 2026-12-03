import { Component, inject } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import { Title } from '@angular/platform-browser';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { catchError, forkJoin, of } from 'rxjs';
import { API_BASE_URL } from '../../core/config/api.config';
import { RESUME_ACCEPT, RESUME_MAX_MB, resumeFileError } from '../../core/config/upload.config';
import { errorText } from '../../core/utils/http-error';
import { PortalColors, portalColors } from '../../core/models/client-configuration.model';
import { PublicApp, PublicFooter, PublicJob } from '../../core/models/public-app.model';
import { FooterEditorComponent } from './footer-editor.component';
import { AuthService } from '../../core/services/auth.service';
import { PublicAppService } from '../../core/services/public-app.service';
import { skillList } from '../../core/models/hiring.model';
import { PillComponent } from '../../shared/components/pill/pill.component';

/**
 * The reusable public client application, shown at /app/:slug (needs a login for that client).
 * One page for every client: the slug in the URL decides whose name, logo, theme, jobs and process it shows.
 *
 * UI-only refresh: the template markup and styles were rearranged. All bindings, text and logic are unchanged.
 */
@Component({
  selector: 'app-public-app',
  imports: [PillComponent, FormsModule, FooterEditorComponent, RouterLink],
  styles: `
    :host { display: block; min-height: 100vh; background: #f6f7fb; color: #101828; -webkit-font-smoothing: antialiased; }
    .center { min-height: 100vh; display: flex; flex-direction: column; align-items: center; justify-content: center; text-align: center; padding: 24px; }
    .center h1 { font-size: 24px; margin: 0 0 8px; } .center p { color: #667085; margin: 0 0 16px; }
    .wrap { max-width: 1160px; margin: 0 auto; padding: 0 32px; }
    .site { min-height: 100vh; display: flex; flex-direction: column; }
    .site > main { flex: 1 0 auto; width: 100%; }

    /* hero */
    .hero { position: relative; overflow: hidden; padding: 60px 0 68px; color: var(--on-header);
      background: radial-gradient(800px 380px at 90% -30%, color-mix(in srgb, var(--on-header) 16%, transparent), transparent 65%), linear-gradient(135deg, var(--accent), var(--accent2)); }
    .hero::after { content: ''; position: absolute; inset: 0; pointer-events: none; background-size: 44px 44px;
      background-image: linear-gradient(color-mix(in srgb, var(--on-header) 7%, transparent) 1px, transparent 1px), linear-gradient(90deg, color-mix(in srgb, var(--on-header) 7%, transparent) 1px, transparent 1px);
      -webkit-mask-image: linear-gradient(100deg, transparent 30%, #000); mask-image: linear-gradient(100deg, transparent 30%, #000); }
    .hero .wrap { position: relative; z-index: 1; }
    .brand { display: flex; align-items: center; gap: 28px; min-width: 0; }
    .brand img, .mark { flex: none; width: 96px; height: 96px; border-radius: 22px; background: #fff; object-fit: contain; padding: 10px; box-shadow: 0 0 0 1px rgba(255,255,255,.35), 0 14px 34px rgba(0,0,0,.22); }
    .brand img { color: transparent; font-size: 0; }
    .mark { display: flex; align-items: center; justify-content: center; font-size: 40px; font-weight: 700; color: var(--accent-text); }
    .brand-text { min-width: 0; }
    .brand h1 { margin: 0; color: inherit; font-family: 'Poppins', system-ui, sans-serif; font-size: 40px; line-height: 1.12; font-weight: 700; letter-spacing: -.02em; }
    .by { display: inline-block; margin: 12px 0 0; padding: 4px 13px; font-size: 12.5px; font-weight: 600; letter-spacing: .02em; border-radius: 999px; background: color-mix(in srgb, var(--on-header) 14%, transparent); border: 1px solid color-mix(in srgb, var(--on-header) 26%, transparent); }
    .desc { margin: 18px 0 0; max-width: 720px; font-size: 16px; line-height: 1.7; opacity: .9; }

    /* layout */
    .layout { display: grid; grid-template-columns: minmax(0, 1fr) 360px; gap: 32px; align-items: start; margin: 44px auto 72px; }
    .layout > section:only-child { grid-column: 1 / -1; }
    .process { position: sticky; top: 24px; display: flex; flex-direction: column; max-height: calc(100vh - 48px); }
    h2 { display: flex; align-items: center; gap: 10px; margin: 0 0 16px; font-size: 19px; font-weight: 700; letter-spacing: -.015em; color: #101828; }
    .head-row { display: flex; align-items: center; justify-content: space-between; gap: 12px; flex-wrap: wrap; margin-bottom: 16px; }
    .head-row h2 { margin: 0; }
    .count { color: var(--accent-text); background: color-mix(in srgb, var(--accent) 9%, #fff); box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--accent) 22%, #fff); font-size: 12px; font-weight: 700; border-radius: 999px; padding: 1px 10px; }

    /* manage link (staff only) */
    .manage-bar { display: flex; justify-content: flex-end; margin-top: 4px; padding-top: 18px; border-top: 1px dashed #d5dbe5; }
    .manage-link { display: inline-flex; align-items: center; gap: 8px; background: var(--accent); color: var(--on-accent); border-radius: 10px; padding: 10px 18px; font-size: 14px; font-weight: 600; text-decoration: none; box-shadow: 0 6px 16px -6px color-mix(in srgb, var(--accent) 60%, transparent); transition: filter .15s ease; }
    .manage-link svg { width: 16px; height: 16px; transition: transform .15s ease; }
    .manage-link:hover { filter: brightness(.93); color: var(--on-accent); }
    .manage-link:hover svg { transform: translateX(3px); }
    .manage-link:focus-visible { outline: 2px solid var(--accent-text); outline-offset: 3px; }

    /* job card */
    .job { background: #fff; border: 1px solid #e4e8ef; border-radius: 16px; padding: 26px 28px; margin-bottom: 16px; box-shadow: 0 1px 2px rgba(16,24,40,.04); transition: box-shadow .2s ease, border-color .2s ease; }
    .job:hover { box-shadow: 0 14px 34px -14px rgba(16,24,40,.2); border-color: color-mix(in srgb, var(--accent) 22%, #e4e8ef); }
    .job-head { display: flex; align-items: flex-start; justify-content: space-between; gap: 12px; }
    .job h3 { margin: 0; font-size: 20px; line-height: 1.3; font-weight: 700; letter-spacing: -.015em; color: #101828; }
    .id { display: inline-block; margin-top: 7px; padding: 1px 8px; border-radius: 6px; background: #f2f4f7; color: #475467; font: 600 11.5px/1.7 ui-monospace, Consolas, monospace; letter-spacing: .03em; }
    .meta { display: flex; flex-wrap: wrap; gap: 10px 22px; margin: 18px 0; padding: 14px 0; border-top: 1px solid #eef1f5; border-bottom: 1px solid #eef1f5; }
    .meta span { display: inline-flex; align-items: center; gap: 7px; color: #475467; font-size: 13.5px; font-weight: 500; }
    .meta svg, .apply-btn svg, .applied svg { width: 16px; height: 16px; flex: none; fill: none; stroke: currentColor; stroke-width: 1.9; stroke-linecap: round; stroke-linejoin: round; }
    .meta svg { color: var(--accent-text); opacity: .85; }
    .skills { display: flex; flex-wrap: wrap; gap: 6px; }
    .skills span { color: var(--accent-text); background: color-mix(in srgb, var(--accent) 7%, #fff); border: 1px solid color-mix(in srgb, var(--accent) 18%, #fff); border-radius: 999px; padding: 3px 12px; font-size: 12.5px; font-weight: 500; line-height: 1.6; }
    .job-desc { margin-top: 22px; }
    .job-desc h4 { margin: 0 0 8px; font-size: 12px; font-weight: 700; letter-spacing: .08em; text-transform: uppercase; color: #667085; }
    .job-desc p { white-space: pre-wrap; margin: 0; color: #344054; font-size: 14.5px; line-height: 1.75; }

    /* apply */
    .apply-btn { display: inline-flex; align-items: center; gap: 8px; margin-top: 22px; background: var(--accent); color: var(--on-accent); border: 1px solid var(--accent); border-radius: 10px; padding: 10px 20px; font: inherit; font-weight: 600; cursor: pointer; box-shadow: 0 6px 16px -6px color-mix(in srgb, var(--accent) 60%, transparent); transition: filter .15s ease, transform .15s ease; }
    .apply-btn:hover:not(:disabled) { filter: brightness(.92); }
    .apply-btn:hover:not(:disabled) svg { transform: translateX(2px); }
    .apply-btn svg { transition: transform .15s ease; }
    .apply-btn:active:not(:disabled) { transform: translateY(1px); }
    .apply-btn:focus-visible { outline: 2px solid var(--accent-text); outline-offset: 2px; }
    .apply-btn:disabled { opacity: .6; cursor: not-allowed; }
    .apply-btn.ghost { background: #fff; color: #344054; border-color: #d0d5dd; margin-left: 8px; box-shadow: 0 1px 2px rgba(16,24,40,.05); }
    .apply { margin-top: 22px; padding: 22px; border: 1px solid #e4e8ef; border-radius: 14px; background: #f9fafb; }
    .apply h4 { margin: 0 0 16px; font-size: 16px; font-weight: 700; color: #101828; }
    .apply .row { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; }
    .apply label { display: block; font-size: 13px; font-weight: 600; margin: 0 0 6px; color: #344054; }
    .apply .f { margin-bottom: 14px; }
    .apply input { width: 100%; box-sizing: border-box; padding: 10px 13px; border: 1px solid #d0d5dd; border-radius: 10px; font: inherit; color: #101828; background: #fff; box-shadow: 0 1px 2px rgba(16,24,40,.05); transition: border-color .15s ease, box-shadow .15s ease; }
    .apply input:focus { outline: 0; border-color: var(--accent); box-shadow: 0 0 0 4px color-mix(in srgb, var(--accent) 16%, transparent); }
    .apply input[type=file] { padding: 6px; color: #667085; cursor: pointer; }
    .apply input[type=file]::file-selector-button { margin-right: 10px; padding: 6px 12px; border: 1px solid #d0d5dd; border-radius: 7px; background: #f9fafb; font: inherit; font-size: 13px; font-weight: 600; color: #344054; cursor: pointer; }
    .apply .hint { color: #667085; font-size: 12px; margin-top: 5px; }
    .apply .err { background: #fef3f2; border: 1px solid #fecdca; color: #b42318; border-radius: 10px; padding: 10px 13px; margin-bottom: 14px; font-size: 13.5px; }
    .applied { display: flex; align-items: flex-start; gap: 10px; margin-top: 22px; background: #ecfdf3; border: 1px solid #abefc6; color: #067647; border-radius: 12px; padding: 14px 16px; font-weight: 500; }
    .applied svg { margin-top: 2px; }
    .empty { background: #fff; border: 1px dashed #d0d5dd; border-radius: 16px; padding: 48px 32px; text-align: center; color: #667085; margin-bottom: 16px; }

    /* hiring process */
    ol.steps { list-style: none; margin: 0; padding: 24px 22px 4px; overflow-y: auto; min-height: 0; background: #fff; border: 1px solid #e4e8ef; border-radius: 16px; box-shadow: 0 1px 2px rgba(16,24,40,.04); }
    ol.steps li { position: relative; display: flex; gap: 14px; align-items: flex-start; padding-bottom: 20px; }
    ol.steps li:not(:last-child)::before { content: ''; position: absolute; left: 13px; top: 32px; bottom: 2px; width: 2px; border-radius: 1px; background: #e4e8ef; }
    .num { flex: none; width: 28px; height: 28px; border-radius: 50%; display: flex; align-items: center; justify-content: center; font-weight: 700; font-size: 12.5px; color: var(--accent-text); background: color-mix(in srgb, var(--accent) 9%, #fff); box-shadow: inset 0 0 0 1.5px color-mix(in srgb, var(--accent) 35%, #fff); }
    .step-body { padding-top: 3px; min-width: 0; }
    .step-name { font-weight: 600; font-size: 14px; line-height: 1.35; color: #101828; }
    .step-desc { color: #667085; font-size: 13px; line-height: 1.5; margin-top: 2px; }

    /* footer */
    .site-footer { background: var(--footer-bg); color: var(--on-footer); padding: 44px 0 0; font-size: 14.5px; line-height: 1.6; }
    .foot-grid { display: flex; flex-wrap: wrap; gap: 28px 64px; align-items: flex-start; padding-bottom: 32px; }
    .foot-col { flex: 1 1 220px; min-width: 0; }
    .foot-brand { flex: 1.6 1 280px; max-width: 460px; }
    .foot-name { display: block; font-size: 19px; font-weight: 700; line-height: 1.25; letter-spacing: -.01em; margin-bottom: 8px; }
    .foot-text { margin: 0; opacity: .85; white-space: pre-line; }
    .foot-list { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 12px; }
    .foot-item { display: flex; align-items: flex-start; gap: 12px; min-width: 0; overflow-wrap: anywhere; }
    .foot-item address { font-style: normal; white-space: pre-line; }
    .ico { flex: none; width: 18px; height: 18px; margin-top: 3px; opacity: .8; }
    .site-footer a { color: inherit; text-decoration: none; }
    .site-footer a:hover span, .site-footer a:focus-visible span { text-decoration: underline; text-underline-offset: 3px; }
    .site-footer a:focus-visible, .foot-edit-btn:focus-visible { outline: 2px solid currentColor; outline-offset: 3px; border-radius: 4px; }
    .foot-bar { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 12px 24px; padding: 18px 0; border-top: 1px solid color-mix(in srgb, var(--on-footer) 18%, transparent); }
    .foot-copy { margin: 0; font-size: 13px; opacity: .8; }
    .foot-edit-btn { display: inline-flex; align-items: center; gap: 8px; background: transparent; color: var(--on-footer); border: 1px solid color-mix(in srgb, var(--on-footer) 35%, transparent); border-radius: 999px; padding: 6px 14px; font: inherit; font-size: 13px; font-weight: 600; cursor: pointer; transition: background .15s ease; }
    .foot-edit-btn .ico { width: 14px; height: 14px; margin: 0; opacity: 1; }
    .foot-edit-btn:hover { background: color-mix(in srgb, var(--on-footer) 12%, transparent); }
    .foot-actions { display: flex; flex-wrap: wrap; gap: 10px; }
    .foot-editor { padding-bottom: 24px; }

    @media (max-width: 900px) {
      .layout { grid-template-columns: minmax(0, 1fr); gap: 28px; margin-top: 28px; }
      .process { position: static; max-height: none; }
      .brand h1 { font-size: 32px; }
    }
    @media (max-width: 560px) {
      .wrap { padding: 0 16px; }
      .hero { padding: 32px 0 36px; }
      .brand { gap: 16px; }
      .brand img, .mark { width: 64px; height: 64px; border-radius: 16px; padding: 7px; }
      .mark { font-size: 26px; }
      .brand h1 { font-size: 24px; }
      .desc { font-size: 14.5px; }
      .job { padding: 20px 18px; }
      .job h3 { font-size: 17px; }
      .apply { padding: 16px; }
      .apply .row { grid-template-columns: 1fr; gap: 0; }
      .manage-bar { justify-content: stretch; }
      .manage-link { width: 100%; justify-content: center; }
      ol.steps { padding: 18px 16px 2px; }
      .site-footer { padding-top: 28px; }
      .foot-grid { gap: 22px; padding-bottom: 24px; }
    }
  `,
  template: `
    @if (loading) {
      <div class="center"><div class="spinner"></div></div>
    } @else if (notFound) {
      <div class="center"><h1>Application not found</h1><p>This link is not active. Please check the address.</p></div>
    } @else if (loadError || !app) {
      <div class="center"><h1>Could not load this application</h1><p>Please try again in a moment.</p>
        <button class="btn" (click)="load(slug)">Try again</button></div>
    } @else {
      <div class="site" [style.--accent]="colors.header" [style.--accent2]="colors.header2" [style.--on-header]="colors.onHeader"
           [style.--on-accent]="colors.onHeader" [style.--accent-text]="colors.accentText"
           [style.--footer-bg]="colors.footer" [style.--on-footer]="colors.onFooter">
        <header class="hero">
          <div class="wrap">
            <div class="brand">
              @if (logo) { <img [src]="logo" [alt]="app.name + ' logo'" /> } @else { <div class="mark">{{ app.name.charAt(0).toUpperCase() }}</div> }
              <div class="brand-text">
                <h1>{{ app.applicationName || app.name }}</h1>
                <p class="by">{{ app.name }}</p>
                @if (app.description) { <p class="desc">{{ app.description }}</p> }
              </div>
            </div>
          </div>
        </header>

        <main class="wrap layout">
          <section class="positions">
            <div class="head-row">
              <h2>Open positions <span class="count">{{ jobs.length }}</span></h2>
            </div>
            @if (jobs.length === 0) {
              <div class="empty">There are no open positions right now. Please check back soon.</div>
            } @else {
              @for (j of jobs; track j.id) {
                <article class="job">
                  <div class="job-head">
                    <div><h3>{{ j.jobTitle }}</h3><div class="id">{{ j.jobId }}</div></div>
                    <app-pill [label]="j.priority" />
                  </div>
                  <div class="meta">
                    <span><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="3"/></svg>{{ j.location }}</span>
                    <span><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="2" y="7" width="20" height="14" rx="2"/><path d="M16 7V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v2"/></svg>{{ j.employmentType }}</span>
                    <span><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>{{ j.minExperience }}–{{ j.maxExperience }} years</span>
                    <span><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.9M16 3.1a4 4 0 0 1 0 7.8"/></svg>{{ j.numberOfPositions }} position{{ j.numberOfPositions === 1 ? '' : 's' }}</span>
                    @if (j.department) { <span><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 21h18M5 21V7l7-4 7 4v14M10 21v-4h4v4"/></svg>{{ j.department }}</span> }
                  </div>
                  <div class="skills">@for (s of skills(j.requiredSkills); track s) { <span>{{ s }}</span> }</div>
                  <div class="job-desc"><h4>Job description</h4><p>{{ j.jobDescription }}</p></div>

                  @if (applied.has(j.id)) {
                    <div class="applied" role="status"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="m8 12 3 3 5-6"/></svg><span>Your application has been submitted. We will contact you if your profile matches.</span></div>
                  } @else if (applyingId === j.id) {
                    <form class="apply" (ngSubmit)="submit(j)">
                      <h4>Apply for {{ j.jobTitle }}</h4>
                      @if (applyError) { <div class="err" role="alert">{{ applyError }}</div> }
                      <div class="row">
                        <div class="f"><label for="an-{{ j.id }}">Full name *</label>
                          <input id="an-{{ j.id }}" name="fullName" maxlength="150" autocomplete="name" [(ngModel)]="form.fullName" /></div>
                        <div class="f"><label for="ae-{{ j.id }}">Email *</label>
                          <input id="ae-{{ j.id }}" name="email" type="email" maxlength="150" autocomplete="email" [(ngModel)]="form.email" /></div>
                      </div>
                      <div class="row">
                        <div class="f"><label for="ap-{{ j.id }}">Phone</label>
                          <input id="ap-{{ j.id }}" name="phone" maxlength="30" autocomplete="tel" [(ngModel)]="form.phone" /></div>
                        <div class="f"><label for="ar-{{ j.id }}">Resume *</label>
                          <input id="ar-{{ j.id }}" name="resume" type="file" [accept]="accept" (change)="pick($event)" />
                          <div class="hint">PDF, DOC or DOCX, up to {{ maxMb }} MB.</div></div>
                      </div>
                      <button class="apply-btn" type="submit" [disabled]="submitting">{{ submitting ? 'Submitting…' : 'Submit application' }}</button>
                      <button class="apply-btn ghost" type="button" [disabled]="submitting" (click)="cancelApply()">Cancel</button>
                    </form>
                  } @else {
                    <button class="apply-btn" type="button" (click)="startApply(j)">Apply now<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14M12 5l7 7-7 7"/></svg></button>
                  }
                </article>
              }
            }
            @if (canManage) {
              <div class="manage-bar">
                <a class="manage-link" [routerLink]="['/app', slug, 'manage', 'requirements']">Manage requirements
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14"/><path d="m12 5 7 7-7 7"/></svg></a>
              </div>
            }
          </section>

          @if (app.stages.length > 0) {
            <section class="process">
              <h2>Hiring process</h2>
              <ol class="steps">
                @for (s of app.stages; track s.code; let i = $index) {
                  <li><span class="num">{{ i + 1 }}</span>
                    <div class="step-body"><div class="step-name">{{ s.name }}</div>@if (s.description) { <div class="step-desc">{{ s.description }}</div> }</div></li>
                }
              </ol>
            </section>
          }
        </main>

        <footer class="site-footer">
          <div class="wrap">
            <div class="foot-grid">
              @if (footer.companyName || footer.customText) {
                <div class="foot-col foot-brand">
                  @if (footer.companyName) { <strong class="foot-name">{{ footer.companyName }}</strong> }
                  @if (footer.customText) { <p class="foot-text">{{ footer.customText }}</p> }
                </div>
              }
              @if (footer.address) {
                <div class="foot-col">
                  <ul class="foot-list">
                    <li class="foot-item"><svg class="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="3"/></svg><address>{{ footer.address }}</address></li>
                  </ul>
                </div>
              }
              @if (footer.email || footer.phone || footer.website) {
                <div class="foot-col">
                  <ul class="foot-list">
                    @if (footer.email) { <li class="foot-item"><svg class="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="2" y="4" width="20" height="16" rx="2"/><path d="m22 7-10 6L2 7"/></svg><a [href]="'mailto:' + footer.email"><span>{{ footer.email }}</span></a></li> }
                    @if (footer.phone) { <li class="foot-item"><svg class="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1 1 .4 1.9.7 2.8a2 2 0 0 1-.5 2.1L8.1 9.9a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.8.7a2 2 0 0 1 1.7 2Z"/></svg><a [href]="'tel:' + footer.phoneDial"><span>{{ footer.phone }}</span></a></li> }
                    @if (footer.website) { <li class="foot-item"><svg class="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="10"/><path d="M2 12h20"/><path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10Z"/></svg><a [href]="footer.website" target="_blank" rel="noopener noreferrer"><span>{{ footer.websiteLabel }}</span></a></li> }
                  </ul>
                </div>
              }
            </div>

            <div class="foot-bar">
              <p class="foot-copy">{{ footer.copyright }}</p>
              <div class="foot-actions">
                @if (canEditFooter && !editingFooter) {
                  <button class="foot-edit-btn" type="button" (click)="editingFooter = true"><svg class="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z"/></svg>Edit footer</button>
                }
                <button class="foot-edit-btn" type="button" (click)="logout()"><svg class="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><path d="m16 17 5-5-5-5"/><path d="M21 12H9"/></svg>Logout</button>
              </div>
            </div>

            @if (canEditFooter && editingFooter) {
              <div class="foot-editor">
                <app-footer-editor [slug]="slug" [footer]="app.footer" (saved)="onFooterSaved($event)" (cancel)="editingFooter = false" />
              </div>
            }
          </div>
        </footer>
      </div>
    }
  `,
})
export class PublicAppComponent {
  private service = inject(PublicAppService);
  private title = inject(Title);
  private auth = inject(AuthService);
  private router = inject(Router);

  slug = '';
  app?: PublicApp;
  jobs: PublicJob[] = [];
  loading = true;
  notFound = false;
  loadError = false;
  skills = skillList;

  // ---- footer editing (only for roles allowed by FOOTER_EDIT_ROLES in AuthService) ----
  editingFooter = false;
  get canEditFooter() { return this.auth.canEditFooter(this.slug); }

  /** Opens the hiring screens of this website. Any logged-in user of this client for now; roles come later. */
  get canManage() { return this.auth.isClientLoggedIn(this.slug); }

  onFooterSaved(footer: PublicFooter) {
    if (this.app) this.app = { ...this.app, footer }; // the footer on this page updates straight away
    this.editingFooter = false;
  }

  // ---- applying for a job ----
  accept = RESUME_ACCEPT;
  maxMb = RESUME_MAX_MB;
  applyingId: number | null = null;
  applied = new Set<number>();
  form = { fullName: '', email: '', phone: '' };
  file: File | null = null;
  submitting = false;
  applyError = '';

  startApply(job: PublicJob) {
    if (this.submitting) return;
    this.applyingId = job.id;
    this.form = { fullName: '', email: '', phone: '' };
    this.file = null; this.applyError = '';
  }

  cancelApply() {
    if (this.submitting) return;
    this.applyingId = null; this.applyError = '';
  }

  pick(event: Event) {
    this.file = (event.target as HTMLInputElement).files?.[0] ?? null;
  }

  submit(job: PublicJob) {
    if (this.submitting) return; // ignore a second click while the first request is running
    const name = this.form.fullName.trim();
    const email = this.form.email.trim();
    if (!name) { this.applyError = 'Please enter your full name.'; return; }
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) { this.applyError = 'Please enter a valid email address.'; return; }
    const fileProblem = resumeFileError(this.file);
    if (fileProblem || !this.file) { this.applyError = fileProblem ?? 'Please choose your resume.'; return; }

    const data = new FormData();
    data.append('fullName', name);
    data.append('email', email);
    if (this.form.phone.trim()) data.append('phone', this.form.phone.trim());
    data.append('resume', this.file);

    this.submitting = true; this.applyError = '';
    this.service.apply(this.slug, job.jobId, data).subscribe({
      next: () => { this.submitting = false; this.applied.add(job.id); this.applyingId = null; },
      error: (err: HttpErrorResponse) => { this.submitting = false; this.applyError = errorText(err); },
    });
  }

  /** Ends this client website's session only. The Admin Portal session is not touched. */
  logout() {
    this.auth.logout(this.slug);
    this.router.navigateByUrl(`/app/${encodeURIComponent(this.slug)}/login`);
  }

  constructor() {
    // Subscribing (not just reading the snapshot) keeps the page correct if the slug changes in the same tab.
    inject(ActivatedRoute).paramMap.subscribe((p) => this.load(p.get('slug') ?? ''));
  }

  load(slug: string) {
    this.slug = slug;
    this.loading = true; this.notFound = false; this.loadError = false; this.app = undefined; this.jobs = []; this.editingFooter = false;
    forkJoin({
      app: this.service.getApplication(slug),
      jobs: this.service.getOpenJobs(slug).pipe(catchError(() => of([] as PublicJob[]))), // jobs failing should not hide the page
    }).subscribe({
      next: ({ app, jobs }) => {
        this.app = app; this.jobs = jobs; this.loading = false;
        this.title.setTitle(app.applicationName || app.name);
      },
      error: (err: HttpErrorResponse) => {
        this.loading = false;
        if (err.status === 404) this.notFound = true; else this.loadError = true;
      },
    });
  }

  /** Header and footer colours. Records saved before colours existed fall back to their theme's preset. */
  get colors(): PortalColors { return portalColors(this.app); }

  /** Footer content with empty fields already removed, so the template only shows what is set. */
  get footer() {
    const a = this.app;
    const t = (v: string | null | undefined) => (v ?? '').trim();
    const website = t(a?.footer?.websiteUrl);
    const safeSite = /^https?:\/\//i.test(website) ? website : '';
    const phone = t(a?.footer?.phone);
    return {
      companyName: t(a?.footer?.companyName),
      address: t(a?.footer?.address),
      email: t(a?.footer?.contactEmail),
      phone,
      phoneDial: phone.replace(/[^\d+]/g, ''),
      website: safeSite,
      websiteLabel: safeSite.replace(/^https?:\/\//i, '').replace(/\/$/, ''),
      customText: t(a?.footer?.customText),
      // Nothing configured: a plain default line so the footer is never an empty coloured bar.
      copyright: t(a?.footer?.copyrightText) || `© ${new Date().getFullYear()} ${a?.name ?? ''}`.trim(),
    };
  }
  get logo() { return this.app?.logoUrl ? API_BASE_URL + this.app.logoUrl : null; }
}