/**
 * Connect — Import wizard, customer view of ArenaSync.
 * Source: ArenaSync_Mockup_v12.html, page-import, persona "Customer", version V3.
 *
 *   1 Provider          pick a data source (V4+ providers shown as "Coming soon")
 *   2 Credentials       tenant (locked to the club) · API config · scopes · period ·
 *                       advanced settings · terms
 *   3 Scrape & datafit  live progress per scope (simulated)
 *   4 Review & import   datafit preview · push to staging / production · create flow
 *
 * Left out (not V3 / not customer): V4 delta sync, V5 AI mapping, Vx DPA + dry-run,
 * links to Quality report / Flow detail pages that are not part of Connect.
 */
import React from 'react';
import { DS, TY } from '../../utils/designSystem';
import Ico from '../../utils/icons';
import { Btn } from '../../components/Btn';
import { Chip } from '../../components/Chip';
import { Field, SearchField } from '../../components/Field';
import { Select } from '../../components/Select';
import { Checkbox } from '../../components/Controls';
import { StatusBadge, Badge } from '../../components/Tag';
import { Stepper } from '../../components/Stepper';
import { Toast } from '../../components/Toast';
import { PageHeader } from '../../components/PageHeader';
import { KpiCard } from '../../components/Kpi';
import { StatePreview } from '../../components/StatePreview';
import { Section, Note, SubBlock, WizFooter, Code, ProgressBar } from './ConnectUI';
import {
  TENANT, SESSION_ID, STEPS, PROVIDERS, SCOPES, DATE_RANGES, SCHEDULES, PROFILES, ON_FAILURE,
  PREVIEW_COLUMNS, PREVIEW_ROWS, isAvailable, progressMessage,
} from './connectMock';

const fmtDate = (d) => d.toISOString().slice(0, 10);
const nf = (n) => n.toLocaleString('en-US');

function rangeFor(id) {
  const end = new Date();
  const start = new Date(end);
  if (id === 'last5') start.setDate(start.getDate() - 4);
  else if (id === 'lastMonth') start.setDate(start.getDate() - 30);
  else if (id === 'currentMonth') start.setDate(1);
  return [fmtDate(start), fmtDate(end)];
}
const daysBetween = (a, b) => Math.round((new Date(b) - new Date(a)) / 86400000) + 1;

const initials = (name) => name.split(/[\s—]+/).slice(0, 2).map(w => w[0] || '').join('').toUpperCase();

// ── Step 1 — provider card ────────────────────────────────────────────────────
function ProviderCard({ p, selected, onSelect }) {
  const locked = !isAvailable(p.minVersion);
  const [hover, setHover] = React.useState(false);
  const [logoOk, setLogoOk] = React.useState(true); // falls back to initials if no file in public/logos
  return (
    <div role="button" tabIndex={locked ? -1 : 0}
      onClick={locked ? undefined : onSelect}
      onKeyDown={(e) => { if (!locked && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); onSelect(); } }}
      onMouseEnter={() => setHover(true)} onMouseLeave={() => setHover(false)}
      style={{
        display: 'flex', alignItems: 'center', gap: 12, padding: 14, borderRadius: DS.radiusLg, boxSizing: 'border-box',
        border: `1px solid ${selected ? DS.borderFocus : hover && !locked ? DS.borderStrong : DS.borderSection}`,
        background: selected ? DS.brandPrimarySubtle : DS.surfaceCanvas,
        cursor: locked ? 'not-allowed' : 'pointer', opacity: locked ? 0.55 : 1,
        transition: 'border-color .15s, background .15s',
      }}>
      <span style={{ width: 40, height: 40, flexShrink: 0, borderRadius: DS.radiusLg, background: DS.surfaceSubtle,
                     display: 'flex', alignItems: 'center', justifyContent: 'center',
                     ...TY.bodyMdBold, fontFamily: DS.ff, color: DS.textStrong, overflow: 'hidden' }}>
        {logoOk
          ? <img src={p.logo || `/logos/${p.key}.png`} alt="" onError={() => setLogoOk(false)}
                 style={{ width: '100%', height: '100%', objectFit: 'contain' }} />
          : initials(p.name)}
      </span>
      <span style={{ display: 'flex', flexDirection: 'column', gap: 2, minWidth: 0, flex: 1 }}>
        <span style={{ ...TY.bodyMdBold, fontFamily: DS.ff, color: DS.textStrong }}>{p.name}</span>
        <span style={{ ...TY.labelMd, fontFamily: DS.ff, color: DS.textMuted, textTransform: 'uppercase' }}>{p.cat}</span>
        {locked && <span style={{ marginTop: 4 }}><Badge tone="neutral">Coming soon</Badge></span>}
      </span>
      {selected && (
        <span style={{ width: 20, height: 20, borderRadius: '50%', background: DS.actionPrimary, flexShrink: 0,
                       display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <Ico.Check s={12} c={DS.textOnBrand} />
        </span>
      )}
    </div>
  );
}

// ── Page ──────────────────────────────────────────────────────────────────────
export default function ConnectImport() {
  const [step, setStep]           = React.useState(0);           // 0-based, matches Stepper
  const [query, setQuery]         = React.useState('');
  const [providerKey, setProvider] = React.useState(null);
  const [apiKey, setApiKey]       = React.useState('');
  const [login, setLogin]         = React.useState('');
  const [password, setPassword]   = React.useState('');
  const [scopes, setScopes]       = React.useState(SCOPES.map(s => s.key));
  const [range, setRange]         = React.useState('lastMonth');
  const [custom, setCustom]       = React.useState(rangeFor('lastMonth'));
  const [schedule, setSchedule]   = React.useState('daily');
  const [profile, setProfile]     = React.useState('sport');
  const [onFailure, setOnFailure] = React.useState('retry');
  const [terms, setTerms]         = React.useState(false);
  const [progress, setProgress]   = React.useState(0);
  const [failed, setFailed]       = React.useState(false);
  const [pushed, setPushed]       = React.useState({ staging: false, prod: false });
  const [toast, setToast]         = React.useState(null);

  const notify = (m) => { setToast(m); setTimeout(() => setToast(null), 2600); };
  const provider = PROVIDERS.find(p => p.key === providerKey);
  const visible = PROVIDERS.filter(p => `${p.name} ${p.cat}`.toLowerCase().includes(query.trim().toLowerCase()));
  const [start, end] = range === 'custom' ? custom : rangeFor(range);
  const days = daysBetween(start, end);
  const rangeError = range === 'custom' && (days < 1 || days > 31) ? 'Select between 1 and 31 days.' : null;

  const needs = (f) => provider?.auth.includes(f);
  const step2Valid = !!provider && terms && scopes.length > 0 && !rangeError
    && (!needs('apiKey') || apiKey.trim()) && (!needs('login') || login.trim()) && (!needs('password') || password.trim());

  // Step 3 — simulated scrape
  React.useEffect(() => {
    if (step !== 2 || failed) return undefined;
    if (progress >= 100) {
      const t = setTimeout(() => setStep(3), 900);
      return () => clearTimeout(t);
    }
    const t = setInterval(() => setProgress(p => Math.min(100, p + 3 + Math.random() * 5)), 400);
    return () => clearInterval(t);
  }, [step, progress, failed]);

  const reset = () => {
    setStep(0); setProvider(null); setApiKey(''); setLogin(''); setPassword(''); setTerms(false);
    setProgress(0); setFailed(false); setPushed({ staging: false, prod: false });
  };
  const startScrape = () => { setProgress(0); setFailed(false); setStep(2); };

  // Prototype shortcut: jump to any step with sensible demo data
  const jumpTo = (id) => {
    const n = Number(id);
    if (n >= 1 && !providerKey) setProvider('weezevent');
    if (n >= 2) { setTerms(true); setApiKey('demo-key'); setLogin('julie.mercier'); setPassword('••••'); }
    setFailed(false);
    setProgress(n === 2 ? 0 : n > 2 ? 100 : 0);
    setStep(n);
  };

  // Deep link for demos: /connect?step=1..4 opens that step with demo data
  React.useEffect(() => {
    const s = Number(new URLSearchParams(window.location.search).get('step'));
    if (s >= 2 && s <= 4) jumpTo(String(s - 1));
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const label = { ...TY.labelMd, fontFamily: DS.ff, color: DS.textStrong, marginBottom: 4, display: 'block' };
  const grid2 = { display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: 12 };

  // ── Step 1 ──
  const renderProvider = () => (
    <Section title="Select your data source"
      sub="Choose from supported ticketing, file-drop and e-commerce platforms — or search for a new one.">
      <SearchField value={query} onChange={e => setQuery(e.target.value)} placeholder="Search by name or category…" style={{ width: '100%' }} />
      <span style={{ ...TY.bodySm, fontFamily: DS.ff, color: DS.textSecondary }}>{visible.length} platforms available</span>
      {visible.length === 0
        ? <Note>No platform matches “{query}”. Contact your Arenametrix CSM to request a new connector.</Note>
        : (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(240px, 1fr))', gap: 12 }}>
            {visible.map(p => <ProviderCard key={p.key} p={p} selected={providerKey === p.key} onSelect={() => setProvider(p.key)} />)}
          </div>
        )}
      <WizFooter info={provider ? <>Selected: <strong style={{ color: DS.textStrong }}>{provider.name}</strong></> : 'No provider selected yet.'}>
        <Btn type="Primary" iconRight={<Ico.ArrowRightSmall />} disabled={!provider} onClick={() => setStep(1)}>Continue</Btn>
      </WizFooter>
    </Section>
  );

  // ── Step 2 ──
  const renderCredentials = () => (
    <Section title={`Connect to ${provider?.name ?? 'your provider'}`}
      sub="Provide credentials, define the analysis window and accept the data processing terms.">
      <SubBlock title="Target tenant" sub="Where the imported data will land.">
        <div>
          <Select value={TENANT} options={[{ value: TENANT, label: TENANT }]} disabled width={320} />
          <span style={{ ...TY.captionSm, fontFamily: DS.ff, color: DS.textMuted, display: 'block', marginTop: 4 }}>Locked to your organisation.</span>
        </div>
      </SubBlock>

      <SubBlock title="API configuration" sub={`Connect to ${provider?.name} — credentials are encrypted at rest.`}>
        {needs('apiKey') && (
          <Field label="API key" required type="password" value={apiKey} onChange={e => setApiKey(e.target.value)}
            placeholder="Enter your API key" style={{ maxWidth: 560 }} />
        )}
        {(needs('login') || needs('password')) && (
          <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
            {needs('login') && <Field label="Login" required value={login} onChange={e => setLogin(e.target.value)} placeholder="Username or email" />}
            {needs('password') && <Field label="Password" required type="password" value={password} onChange={e => setPassword(e.target.value)} placeholder="••••••••" />}
          </div>
        )}
        <Note><strong>{provider?.name} tip</strong> — {provider?.hint}</Note>
      </SubBlock>

      <SubBlock title="Scopes to scrape" sub="Pick which scopes to pull. Multiple scopes are joined via the canonical data model.">
        <div style={grid2}>
          {SCOPES.map(s => (
            <Checkbox key={s.key} checked={scopes.includes(s.key)}
              onChange={() => setScopes(cur => cur.includes(s.key) ? cur.filter(k => k !== s.key) : [...cur, s.key])}
              label={<span><strong>{s.label}</strong> — {s.desc}</span>} />
          ))}
        </div>
        {scopes.length === 0 && <span style={{ ...TY.labelMd, fontWeight: 400, fontFamily: DS.ff, color: DS.feedbackError }}>Select at least one scope.</span>}
      </SubBlock>

      <SubBlock title="Analysis period" sub="Select up to 31 days. The session config is locked at run time for full reproducibility.">
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          {DATE_RANGES.map(r => <Chip key={r.id} label={r.label} selected={range === r.id} onClick={() => setRange(r.id)} />)}
        </div>
        {range === 'custom' && (
          <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
            <Field label="Start date" type="date" value={custom[0]} onChange={e => setCustom([e.target.value, custom[1]])} />
            <Field label="End date" type="date" value={custom[1]} onChange={e => setCustom([custom[0], e.target.value])} error={rangeError} />
          </div>
        )}
        {!rangeError && <span style={{ ...TY.bodySm, fontFamily: DS.ff, color: DS.textSecondary }}>Window: {start} → {end} · {days} day{days > 1 ? 's' : ''}</span>}
      </SubBlock>

      <SubBlock title="Advanced settings" sub="Scheduling, transformation profile and replay strategy. Pre-loaded for your organisation.">
        <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap' }}>
          <div><span style={label}>Schedule</span><Select value={schedule} onChange={setSchedule} options={SCHEDULES} width={260} /></div>
          <div><span style={label}>Config profile</span><Select value={profile} onChange={setProfile} options={PROFILES} width={260} /></div>
          <div><span style={label}>On failure</span><Select value={onFailure} onChange={setOnFailure} options={ON_FAILURE} width={300} /></div>
        </div>
      </SubBlock>

      <SubBlock title="Legal & data processing" sub="Required to start an import. Every action is recorded in the audit log.">
        <Checkbox checked={terms} onChange={() => setTerms(t => !t)}
          label="I accept the Terms of Service and Privacy Policy. The session config (API key + credentials + date range) will be logged with my user ID for traceability." />
      </SubBlock>

      <WizFooter info={step2Valid
        ? <span style={{ color: DS.feedbackSuccess }}>● Ready to scrape <strong>{TENANT}</strong></span>
        : 'Fill in the required fields and accept the terms to continue.'}>
        <Btn type="Secondary" iconLeft={<Ico.ArrowLeftSmall />} onClick={() => setStep(0)}>Back</Btn>
        <Btn type="Primary" iconRight={<Ico.ArrowRightSmall />} disabled={!step2Valid} onClick={startScrape}>Start scrape</Btn>
      </WizFooter>
    </Section>
  );

  // ── Step 3 ──
  const renderScrape = () => {
    const active = SCOPES.filter(s => scopes.includes(s.key));
    return (
      <Section title="Scraping & normalizing your data"
        sub="Running scrape → datafit → score against the canonical data model."
        right={failed ? <StatusBadge status="error">Failed · E007</StatusBadge> : <StatusBadge status="info">{Math.round(progress)}% complete</StatusBadge>}>
        <ProgressBar pct={progress} height={8} color={failed ? DS.feedbackError : DS.actionPrimary} />
        {failed
          ? <Note tone="error"><strong>Host unreachable (E007).</strong> {provider?.name} did not respond after 3 retries. Check your credentials and try again.</Note>
          : <span style={{ ...TY.bodyMd, fontFamily: DS.ff, color: DS.textDefault }}>{progressMessage(progress, provider?.name)}</span>}

        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          {active.map(s => {
            const [a, b] = s.window;
            const ratio = progress < a ? 0 : progress >= b ? 1 : (progress - a) / (b - a);
            const state = ratio === 0 ? 'queued' : ratio === 1 ? 'done' : 'running';
            return (
              <div key={s.key} style={{ display: 'flex', flexDirection: 'column', gap: 6, padding: 12, borderRadius: DS.radiusLg, border: `1px solid ${DS.borderSection}` }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <span style={{ ...TY.bodyMdBold, fontFamily: DS.ff, color: DS.textStrong }}>{s.label}</span>
                  <span style={{ ...TY.bodySm, fontFamily: DS.ff, color: DS.textMuted, flex: 1 }}>
                    {state === 'queued' ? 'Queued' : `· ${nf(Math.round(s.total * ratio))} / ${nf(s.total)} records`}
                  </span>
                  <StatusBadge status={state === 'done' ? 'success' : state === 'running' ? 'info' : 'inactive'}>
                    {state === 'done' ? 'Done' : state === 'running' ? 'Running' : 'Queued'}
                  </StatusBadge>
                </div>
                <ProgressBar pct={ratio * 100} color={state === 'done' ? DS.feedbackSuccess : DS.actionPrimary} />
              </div>
            );
          })}
        </div>

        <WizFooter info={<>Session <Code>{SESSION_ID}</Code> — config locked at start, logged in the audit trail.</>}>
          {failed
            ? <>
                <Btn type="Secondary" iconLeft={<Ico.ArrowLeftSmall />} onClick={() => setStep(1)}>Back to credentials</Btn>
                <Btn type="Primary" iconLeft={<Ico.Refresh />} onClick={startScrape}>Retry</Btn>
              </>
            : <Btn type="Secondary" disabled={progress >= 100} onClick={() => { setStep(1); setProgress(0); notify('Run cancelled'); }}>Cancel run</Btn>}
        </WizFooter>
      </Section>
    );
  };

  // ── Step 4 ──
  const renderReview = () => {
    const total = SCOPES.filter(s => scopes.includes(s.key)).reduce((n, s) => n + s.total, 0);
    const th = { ...TY.labelMd, fontFamily: DS.ffm, color: DS.textSecondary, padding: '10px 16px', textAlign: 'left', background: DS.surfaceHeader, whiteSpace: 'nowrap' };
    const td = { ...TY.bodySm, fontFamily: DS.ff, color: DS.textDefault, padding: '10px 16px', borderTop: `1px solid ${DS.borderTableSep}`, whiteSpace: 'nowrap' };
    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
        <Section title="Datafit preview — review before push"
          sub={`${scopes.length} scope${scopes.length > 1 ? 's' : ''} scraped and normalized against the canonical model. ${nf(total)} records ready for staging.`}
          right={<StatusBadge status="success">Scrape complete</StatusBadge>}>
          <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap' }}>
            <KpiCard label="Records normalized" value={nf(total)} sub={`across ${scopes.length} scopes`} />
            <KpiCard label="Preliminary quality" value="82%" sub="Field completion, validity, duplicates" />
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
            <span style={{ ...TY.bodyMdBold, fontFamily: DS.ff, color: DS.textStrong, flex: 1 }}>Orders scope — default mapping applied</span>
            <Btn type="Secondary" size="Sm" iconLeft={<Ico.Edit />}>Edit mapping</Btn>
            <Btn type="Secondary" size="Sm" iconLeft={<Ico.Clock />}>Mapping history</Btn>
          </div>
          <div style={{ border: `1px solid ${DS.borderSection}`, borderRadius: DS.radiusLg, overflow: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse' }}>
              <thead><tr>{PREVIEW_COLUMNS.map(c => <th key={c} style={th}>{c}</th>)}</tr></thead>
              <tbody>
                {PREVIEW_ROWS.map(r => (
                  <tr key={r[2]}>
                    {r.map((v, i) => (
                      <td key={i} style={{ ...td, textAlign: i === 3 ? 'right' : 'left', ...(v == null && { background: DS.feedbackErrorBg, color: DS.feedbackErrorText }) }}>
                        {v ?? '— missing'}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <Note tone="error">
            <strong>4.2% of records missing required fields</strong> — mostly <Code>contact.email</Code> and <Code>order.discount_code</Code>.
            PII columns auto-detected and flagged.
          </Note>
        </Section>

        <Section title="Ready to push to staging" sub="Staging is a review area scoped to your organisation, before the live CRM."
          right={<StatusBadge status="success">Validation passed</StatusBadge>}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
            <span style={{ ...TY.bodySm, fontFamily: DS.ff, color: DS.textSecondary, flex: 1 }}>
              Target tenant: <strong style={{ color: DS.textStrong }}>{TENANT}</strong> · Mode: <strong style={{ color: DS.textStrong }}>Staging (review before prod push)</strong> · Approver: <strong style={{ color: DS.textStrong }}>Required</strong>
            </span>
            <Btn type="Secondary" iconLeft={<Ico.Eye />}>Preview staging</Btn>
            <Btn type="Primary" disabled={pushed.staging} iconLeft={pushed.staging ? <Ico.Check /> : null}
              onClick={() => { setPushed(p => ({ ...p, staging: true })); notify('Pushed to staging — awaiting approval'); }}>
              {pushed.staging ? 'Pushed to staging' : 'Push to staging'}
            </Btn>
          </div>
        </Section>

        <Section title="Push to production CRM" sub="Idempotent on identifier · conflict resolution · 1-click rollback.">
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
            <span style={{ ...TY.bodySm, fontFamily: DS.ff, color: DS.textSecondary, flex: 1 }}>
              Mapping version <strong style={{ color: DS.textStrong }}>v8.2.1</strong> (locked at run start) · Last prod push: 2 days ago
            </span>
            <Btn type="Secondary" iconLeft={<Ico.Calendar />}>Schedule push</Btn>
            <Btn type="Primary" disabled={!pushed.staging || pushed.prod}
              onClick={() => { setPushed(p => ({ ...p, prod: true })); notify('Pushed to production'); }}>
              {pushed.prod ? 'Pushed to production' : 'Push to production'}
            </Btn>
          </div>
          {!pushed.staging && <span style={{ ...TY.captionSm, fontFamily: DS.ff, color: DS.textMuted }}>Push to staging first.</span>}
        </Section>

        <WizFooter info="Session locked · All actions audited.">
          <Btn type="Secondary" iconLeft={<Ico.ArrowLeftSmall />} onClick={() => setStep(1)}>Back to credentials</Btn>
          <Btn type="Primary" iconLeft={<Ico.Plus />} onClick={() => { notify(`Flow created — ${provider?.name} will sync ${schedule === 'once' ? 'once' : SCHEDULES.find(s => s.value === schedule).label.toLowerCase()}`); reset(); }}>
            Create flow
          </Btn>
        </WizFooter>
      </div>
    );
  };

  return (
    <div style={{ minHeight: '100%', fontFamily: DS.ff, display: 'flex', flexDirection: 'column', gap: 20, paddingBottom: 48 }}>
      <PageHeader title="New import"
        description="Guided flow creation: from provider selection to a validated flow, in 4 steps."
        actions={<>
          <Btn type="Ghost" onClick={reset}>Cancel</Btn>
          <Btn type="Secondary" onClick={() => notify('Draft saved')}>Save draft</Btn>
        </>} />

      <Stepper current={step} steps={STEPS} onStepClick={(i) => step !== 2 && setStep(i)} />

      {step === 0 && renderProvider()}
      {step === 1 && renderCredentials()}
      {step === 2 && renderScrape()}
      {step === 3 && renderReview()}

      <Toast toast={toast} />
      <StatePreview groups={[
        { label: 'Step', value: String(step), onChange: jumpTo,
          options: STEPS.map((s, i) => ({ id: String(i), label: `${i + 1} · ${s}` })) },
        { label: 'Scrape result', value: failed ? 'error' : 'ok',
          onChange: (v) => { const f = v === 'error'; setFailed(f); if (f) { jumpTo(2); setFailed(true); setProgress(18); } },
          options: [{ id: 'ok', label: 'Success' }, { id: 'error', label: 'Failure (E007)' }] },
      ]} />
    </div>
  );
}
