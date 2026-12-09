/**
 * Destinations — Wallet push composer. Spec §3.5.
 * Left: audience, title (40 max), message (120 max), optional link, send now / schedule.
 * Right: live lock-screen preview on a phone frame.
 * Bottom: reach estimate + consent note + sample of who receives it.
 * BUILD-CUSTOM: LockScreenPreview (no DS node; same phone frame as SMS Management's PhonePreview).
 */
import React from 'react';
import { DS, TY } from '../../utils/designSystem';
import Ico from '../../utils/icons';
import { Btn } from '../../components/Btn';
import { Field, TextArea } from '../../components/Field';
import { Radio } from '../../components/Controls';
import Modal from '../../components/Modal';
import Select from '../../components/Select';
import { Note, DestLogo } from './DestinationsUI';
import { SEGMENTS, SAMPLE_CONTACTS, CLUB, fmt } from './destinationsMock';

const TITLE_MAX = 40;
const BODY_MAX = 120;

function LockScreenPreview({ dest, title, body, when }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 10 }}>
      <div style={{ width: 268, height: 540, borderRadius: 36, background: DS.slate950, padding: 12, flexShrink: 0,
                    boxShadow: '0 18px 50px rgba(0,0,0,0.22)' }}>
        <div style={{ width: '100%', height: '100%', borderRadius: 26, overflow: 'hidden', position: 'relative',
                      background: `linear-gradient(160deg, ${DS.purple800} 0%, ${DS.slate950} 55%, ${DS.brandGradientTo} 130%)`,
                      display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
          <span style={{ width: 90, height: 18, borderRadius: 999, background: DS.slate950, marginTop: 8 }} />
          <Ico.Lock s={16} c={DS.textInverse} />
          <div style={{ ...TY.labelLg, fontFamily: DS.ff, color: DS.textInverse, marginTop: 10, opacity: 0.85 }}>Saturday 13 December</div>
          <div style={{ fontSize: 64, fontWeight: 600, lineHeight: '72px', fontFamily: DS.ff, color: DS.textInverse }}>9:41</div>
          {/* notification */}
          <div style={{ width: 'calc(100% - 20px)', marginTop: 24, borderRadius: 18, padding: '10px 12px', boxSizing: 'border-box',
                        background: 'rgba(255,255,255,0.86)', display: 'flex', gap: 10, alignItems: 'flex-start' }}>
            <DestLogo dest={dest} size={28} />
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}>
                <span style={{ ...TY.labelMd, fontFamily: DS.ff, color: DS.slate950, fontWeight: 600, wordBreak: 'break-word' }}>
                  {title || 'Notification title'}
                </span>
                <span style={{ ...TY.captionSm, fontFamily: DS.ff, color: DS.slate500, flexShrink: 0 }}>{when === 'now' ? 'now' : 'scheduled'}</span>
              </div>
              <div style={{ ...TY.labelMd, fontWeight: 400, fontFamily: DS.ff, color: DS.slate950, marginTop: 2, wordBreak: 'break-word' }}>
                {body || 'Your message appears here as fans will see it on their lock screen.'}
              </div>
              <div style={{ ...TY.captionSm, fontFamily: DS.ff, color: DS.slate500, marginTop: 4 }}>{CLUB} · Matchday pass</div>
            </div>
          </div>
          <span style={{ position: 'absolute', bottom: 10, width: 110, height: 4, borderRadius: 999, background: DS.textInverse, opacity: 0.8 }} />
        </div>
      </div>
      <span style={{ ...TY.labelMd, fontWeight: 400, fontFamily: DS.ff, color: DS.textSecondary }}>Live preview — iPhone lock screen</span>
    </div>
  );
}

export default function WalletComposer({ dest, preset, onClose, onSend }) {
  const presetSeg = preset ? { id: 'preset', name: preset.name, count: preset.count, noConsent: 0.116 } : null;
  const segments = presetSeg ? [presetSeg, ...SEGMENTS] : SEGMENTS;
  const [segId, setSegId] = React.useState(presetSeg ? 'preset' : 'seg-pass-installed');
  const [title, setTitle] = React.useState('');
  const [body, setBody] = React.useState('');
  const [link, setLink] = React.useState('');
  const [when, setWhen] = React.useState('schedule');
  const [at, setAt] = React.useState('2026-12-13T12:30');

  const seg = segments.find((s) => s.id === segId) ?? segments[0];
  const turnedOff = Math.round(seg.count * seg.noConsent);
  const reach = seg.count - turnedOff;
  const tooLong = title.length > TITLE_MAX || body.length > BODY_MAX;
  const canSend = title.trim() && body.trim() && !tooLong && (when === 'now' || at);
  const counter = (n, max) => <span style={{ color: n > max ? DS.feedbackError : DS.textMuted }}>{n}/{max}</span>;

  return (
    <Modal open variant="center" width={980} onClose={onClose} title="New Wallet push"
      subtitle={`Notification on the lock screen of fans who added their pass · ${dest.providerAccount}`}
      footer={(
        <>
          <span style={{ ...TY.bodySm, fontFamily: DS.ff, color: DS.textSecondary, flex: 1 }}>
            <strong style={{ color: DS.textStrong }}>{fmt(reach)} passes</strong> will receive it
          </span>
          <Btn type="Secondary" onClick={onClose}>Cancel</Btn>
          <Btn disabled={!canSend} iconLeft={<Ico.Bell s={16} c={DS.textOnBrand} />}
            onClick={() => onSend({ title: title.trim(), body: body.trim(), link, segmentName: seg.name, reach, excluded: turnedOff,
                                    scheduledAt: when === 'now' ? null : new Date(at).toISOString() })}>
            {when === 'now' ? 'Send now' : 'Schedule'}
          </Btn>
        </>
      )}>
      <div style={{ padding: '20px 24px 24px', display: 'flex', gap: 32, flexWrap: 'wrap' }}>
        <div style={{ flex: '1 1 420px', display: 'flex', flexDirection: 'column', gap: 16, minWidth: 0 }}>
          <Select label="Audience" required portal width="100%" value={segId}
            options={segments.map((s) => ({ value: s.id, label: `${s.name} · ${fmt(s.count)}` }))} onChange={setSegId} />
          <Field label="Title" required value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g. Kick-off in 2 hours!"
            help={<span>Short and clear · {counter(title.length, TITLE_MAX)}</span>}
            error={title.length > TITLE_MAX ? `Keep it under ${TITLE_MAX} characters.` : undefined} style={{ width: '100%' }} />
          <TextArea label="Message" required value={body} onChange={(e) => setBody(e.target.value)} rows={3}
            placeholder="e.g. Gates open at 13:00. Your pass is ready in your wallet — see you at Paris La Défense Arena!"
            help={<span>{counter(body.length, BODY_MAX)}</span>}
            error={body.length > BODY_MAX ? `Keep it under ${BODY_MAX} characters.` : undefined} style={{ width: '100%' }} />
          <Field label="Link (optional)" value={link} onChange={(e) => setLink(e.target.value)} placeholder="https://…" style={{ width: '100%' }} />
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            <span style={{ ...TY.labelMd, fontFamily: DS.ff, color: DS.textStrong }}>When</span>
            <div style={{ display: 'flex', gap: 24, alignItems: 'center', flexWrap: 'wrap' }}>
              <Radio checked={when === 'now'} onChange={() => setWhen('now')} label="Send now" />
              <Radio checked={when === 'schedule'} onChange={() => setWhen('schedule')} label="Schedule" />
              {when === 'schedule' && <Field type="datetime-local" value={at} onChange={(e) => setAt(e.target.value)} style={{ width: 220 }} />}
            </div>
          </div>
          <Note>
            <strong>{fmt(reach)} passes installed</strong> in this segment will get it. Only fans who allow notifications from their pass receive pushes:
            {' '}{fmt(turnedOff)} {turnedOff === 1 ? 'has' : 'have'} turned them off and {turnedOff === 1 ? 'is' : 'are'} left out.
          </Note>
          <div style={{ ...TY.labelMd, fontWeight: 400, fontFamily: DS.ff, color: DS.textSecondary }}>
            Sample: {SAMPLE_CONTACTS.filter((c) => c.consent).map((c) => c.name).join(', ')}…
          </div>
        </div>
        <LockScreenPreview dest={dest} title={title} body={body} when={when} />
      </div>
    </Modal>
  );
}
