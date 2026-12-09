/**
 * Destinations — create-sync wizard (centre modal, 5 steps). Spec §3.4.
 * 1 What to send · 2 Source · 3 Mapping · 4 Consent & frequency · 5 Preview & confirm.
 * Only the sync types the destination supports are enabled. Choosing "Message"
 * on Wallet hands over to the push composer instead (onWalletMessage).
 */
import React from 'react';
import { DS, TY } from '../../utils/designSystem';
import Ico from '../../utils/icons';
import { Btn } from '../../components/Btn';
import { Field } from '../../components/Field';
import { Checkbox } from '../../components/Controls';
import Modal from '../../components/Modal';
import Select from '../../components/Select';
import { Stepper } from '../../components/Stepper';
import { Note, DestLogo, SimpleTable } from './DestinationsUI';
import { SYNC_TYPES, SEGMENTS, EVENT_TYPES, AX_FIELDS, FREQUENCIES, CONSENT_LABEL, SAMPLE_CONTACTS, fmt } from './destinationsMock';

const STEPS = ['What to send', 'Source', 'Mapping', 'Consent', 'Preview'];
const TYPE_ICON = { audience: Ico.Users, event: Ico.Zap, message: Ico.Bell };

function TypeCard({ type, enabled, selected, onClick }) {
  const t = SYNC_TYPES[type];
  const Icon = TYPE_ICON[type];
  return (
    <div role="button" tabIndex={enabled ? 0 : -1} onClick={enabled ? onClick : undefined}
      style={{ flex: '1 1 180px', display: 'flex', flexDirection: 'column', gap: 8, padding: 16, borderRadius: DS.radiusLg, boxSizing: 'border-box',
               border: `1px solid ${selected ? DS.borderFocus : DS.borderSection}`, background: selected ? DS.brandPrimarySubtle : DS.surfaceCanvas,
               cursor: enabled ? 'pointer' : 'not-allowed', opacity: enabled ? 1 : 0.45 }}>
      <span style={{ width: 32, height: 32, borderRadius: DS.radiusMd, background: DS.bgIcons, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <Icon s={18} c={DS.actionPrimary} />
      </span>
      <span style={{ ...TY.bodyMdBold, fontFamily: DS.ff, color: DS.textStrong }}>{t.label}</span>
      <span style={{ ...TY.labelMd, fontWeight: 400, fontFamily: DS.ff, color: DS.textSecondary }}>{enabled ? t.desc : 'Not supported by this destination.'}</span>
    </div>
  );
}

export default function SyncWizard({ dest, preset, onClose, onCreate, onWalletMessage }) {
  const presetSeg = preset ? { id: 'preset', name: preset.name, count: preset.count, noConsent: 0.12 } : null;
  const segments = presetSeg ? [presetSeg, ...SEGMENTS] : SEGMENTS;
  const firstType = dest.supportedSyncTypes.includes('audience') && preset ? 'audience' : dest.supportedSyncTypes[0];

  const [step, setStep] = React.useState(0);
  const [type, setType] = React.useState(firstType);
  const [segId, setSegId] = React.useState(presetSeg ? 'preset' : '');
  const [events, setEvents] = React.useState(['ticket_purchase']);
  const [name, setName] = React.useState(preset?.name ?? '');
  const [mapping, setMapping] = React.useState(dest.fieldMapping);
  const [freq, setFreq] = React.useState(firstType === 'event' ? 'realtime' : 'daily');

  const seg = segments.find((s) => s.id === segId);
  const isEvents = type === 'event';
  const channel = CONSENT_LABEL[dest.consentChannel] ?? 'this channel';
  const matched = isEvents ? events.reduce((n, id) => n + (EVENT_TYPES.find((e) => e.id === id)?.perDay ?? 0), 0) : seg?.count ?? 0;
  const excluded = Math.round(matched * (isEvents ? 0.07 : seg?.noConsent ?? 0.1));
  const sent = matched - excluded;

  const pickType = (t) => {
    if (t === 'message' && dest.id === 'wallet') { onWalletMessage(presetSeg); return; }
    setType(t);
    setFreq(t === 'event' ? 'realtime' : t === 'message' ? 'one_shot' : 'daily');
  };
  const canNext = [
    !!type,
    (isEvents ? events.length > 0 : !!seg) && name.trim().length > 0,
    true, true, true,
  ][step];

  const create = () => onCreate({
    destinationId: dest.id, name: name.trim(), type, frequency: freq, base: matched,
    source: isEvents ? { kind: 'events', eventTypes: events } : { kind: 'segment', segmentId: seg.id, segmentName: seg.name },
  }, { status: 'success', sent, skipped: excluded });

  const freqOptions = (isEvents ? ['realtime'] : type === 'message' ? ['one_shot'] : ['daily', 'hourly', 'one_shot'])
    .map((f) => ({ value: f, label: FREQUENCIES[f] }));

  const body = [
    // 1 — What to send
    <div key="0" style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
      {['audience', 'event', 'message'].map((t) => (
        <TypeCard key={t} type={t} enabled={dest.supportedSyncTypes.includes(t)} selected={type === t} onClick={() => pickType(t)} />
      ))}
    </div>,
    // 2 — Source
    <div key="1" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <Field label="Sync name" required value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Season ticket holders" style={{ width: '100%' }} />
      {isEvents ? (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          <span style={{ ...TY.labelMd, fontFamily: DS.ff, color: DS.textStrong }}>Events to send</span>
          {EVENT_TYPES.map((e) => (
            <Checkbox key={e.id} checked={events.includes(e.id)}
              onChange={() => setEvents((xs) => (xs.includes(e.id) ? xs.filter((x) => x !== e.id) : [...xs, e.id]))}
              label={<span>{e.label} <span style={{ color: DS.textMuted }}>· about {fmt(e.perDay)} a day</span></span>} />
          ))}
        </div>
      ) : (
        <Select label="Segment" required portal width="100%" value={segId} placeholder="Pick a segment"
          options={segments.map((s) => ({ value: s.id, label: `${s.name} · ${fmt(s.count)} contacts` }))}
          onChange={(v) => { setSegId(v); if (!name) setName(segments.find((s) => s.id === v)?.name ?? ''); }} />
      )}
      {presetSeg && !isEvents && segId === 'preset' && <Note>Segment sent from the segmentation engine: “{presetSeg.name}”.</Note>}
    </div>,
    // 3 — Mapping
    <div key="2" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
      <span style={{ ...TY.bodySm, fontFamily: DS.ff, color: DS.textSecondary }}>Pre-filled from the {dest.name} defaults. Change a field if your tool uses another one.</span>
      {mapping.map((m, i) => (
        <div key={m.target} style={{ display: 'grid', gridTemplateColumns: '1fr 24px 1fr', alignItems: 'center', gap: 12 }}>
          <Select portal width="100%" value={m.ax} options={[...new Set([m.ax, ...AX_FIELDS])].map((f) => ({ value: f, label: f }))}
            onChange={(v) => setMapping((ms) => ms.map((x, j) => (j === i ? { ...x, ax: v } : x)))} />
          <Ico.ArrowRight s={16} c={DS.textMuted} />
          <div style={{ ...TY.bodyMd, fontFamily: DS.ff, color: DS.textStrong, display: 'flex', flexDirection: 'column' }}>
            {m.target}
            {m.note && <span style={{ ...TY.labelMd, fontWeight: 400, color: DS.feedbackWarning }}>{m.note}</span>}
          </div>
        </div>
      ))}
    </div>,
    // 4 — Consent & frequency
    <div key="3" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <Note>
        <strong>Consent filter applied automatically.</strong> Only contacts who accepted <strong>{channel}</strong> will be sent.
        {' '}{fmt(excluded)} {isEvents ? 'events a day' : 'contacts'} are left out for this reason.
      </Note>
      <Select label="Frequency" portal width={280} value={freq} options={freqOptions} onChange={setFreq} disabled={freqOptions.length === 1} />
      {isEvents && <span style={{ ...TY.labelMd, fontWeight: 400, fontFamily: DS.ff, color: DS.textSecondary }}>Events leave Arenametrix within a minute of happening.</span>}
    </div>,
    // 5 — Preview & confirm
    <div key="4" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 12, padding: 16, borderRadius: DS.radiusLg, background: DS.surfaceSubtle }}>
        <DestLogo dest={dest} />
        <div style={{ ...TY.bodyMd, fontFamily: DS.ff, color: DS.textDefault }}>
          {isEvents ? (
            <><strong>{fmt(matched)} events a day</strong> match · <strong>{fmt(sent)}</strong> will be sent ({fmt(excluded)} excluded: no consent)</>
          ) : (
            <><strong>{fmt(matched)} contacts</strong> match · <strong>{fmt(sent)}</strong> will be sent ({fmt(excluded)} excluded: no consent)</>
          )}
          <div style={{ ...TY.labelMd, fontWeight: 400, color: DS.textSecondary }}>{SYNC_TYPES[type].label} · {FREQUENCIES[freq]} · to {dest.name}</div>
        </div>
      </div>
      <span style={{ ...TY.labelMd, fontFamily: DS.ff, color: DS.textStrong }}>Sample of 5 contacts</span>
      <SimpleTable columns={[
        { key: 'name', label: 'Contact' },
        { key: 'email', label: 'Email' },
        { key: 'consent', label: 'Will be sent', render: (r) => (r.consent
          ? <span style={{ color: DS.feedbackSuccess }}>Yes</span>
          : <span style={{ color: DS.feedbackErrorText }}>No — no {channel} consent</span>) },
      ]} rows={SAMPLE_CONTACTS} />
    </div>,
  ];

  return (
    <Modal open variant="center" size="lg" onClose={onClose} title={`New sync to ${dest.name}`}
      subtitle="Choose what to send, from which segment, and how often."
      footer={(
        <>
          {step > 0 && <Btn type="Ghost" onClick={() => setStep(step - 1)}>Back</Btn>}
          <span style={{ flex: 1 }} />
          <Btn type="Secondary" onClick={onClose}>Cancel</Btn>
          {step < STEPS.length - 1
            ? <Btn disabled={!canNext} onClick={() => setStep(step + 1)} iconRight={<Ico.ArrowRightSmall s={16} c={DS.textOnBrand} />}>Continue</Btn>
            : <Btn onClick={create}>Create sync</Btn>}
        </>
      )}>
      <div style={{ padding: '20px 24px 24px', display: 'flex', flexDirection: 'column', gap: 20 }}>
        <Stepper steps={STEPS} current={step} onStepClick={(i) => { if (i < step) setStep(i); }} />
        {body[step]}
      </div>
    </Modal>
  );
}
