/**
 * Destinations — small shared building blocks.
 *   Section / Note    re-exported from Loyalty (same DS section shell as Connect)
 *   DestLogo          logo tile (image from public/logos/destinations, initials fallback)
 *   DestStatus        status badge for a destination (Connected / Needs attention / Error / Paused)
 *   SyncTypeBadge     Audience / Events / Message badge
 *   SendToMenu        "Send to…" dropdown of connected destinations, used by Contacts and Lists
 *   KpiRow            wrapping row of KpiCards
 */
import React from 'react';
import { useNavigate } from 'react-router-dom';
import { DS, TY } from '../../utils/designSystem';
import Ico from '../../utils/icons';
import { StatusBadge, Badge } from '../../components/Tag';
import ActionMenu from '../../components/ActionMenu';
import { DEST_STATUS, SYNC_TYPES } from './destinationsMock';
import { useDestinations, connectedDestinations } from './destinationsStore';
export { Section, Note } from '../Loyalty/LoyaltyUI';

const FALLBACK_ICON = { SMS: Ico.Sms, Webhook: Ico.Code, Emailing: Ico.Mail };

export function DestLogo({ dest, size = 40 }) {
  const [ok, setOk] = React.useState(!!dest.logo);
  const Icon = FALLBACK_ICON[dest.category];
  return (
    <span style={{ width: size, height: size, flexShrink: 0, borderRadius: DS.radiusLg, background: DS.surfaceSubtle,
                   display: 'flex', alignItems: 'center', justifyContent: 'center', overflow: 'hidden',
                   ...TY.bodyMdBold, fontFamily: DS.ff, color: DS.textStrong }}>
      {ok ? <img src={dest.logo} alt="" onError={() => setOk(false)} style={{ width: '100%', height: '100%', objectFit: 'contain' }} />
        : Icon ? <Icon s={Math.round(size * 0.5)} c={DS.textSecondary} />
        : dest.name.split(/\s+/).slice(0, 2).map((w) => w[0]).join('').toUpperCase()}
    </span>
  );
}

export function DestStatus({ status }) {
  const s = DEST_STATUS[status];
  return s ? <StatusBadge status={s.badge}>{s.label}</StatusBadge> : null;
}

export function SyncTypeBadge({ type }) {
  const t = SYNC_TYPES[type];
  return t ? <Badge tone={t.tone}>{t.label}</Badge> : null;
}

/* "Send to…" — opens the destination with this segment pre-filled
   (the Wallet composer for Wallet, the create-sync wizard otherwise). */
export function SendToMenu({ segmentName, count, size = 'Md' }) {
  const navigate = useNavigate();
  const store = useDestinations();
  const items = connectedDestinations(store).map((d) => ({
    label: d.name,
    icon: <DestLogo dest={d} size={16} />,
    disabled: d.status === 'paused',
    onClick: () => navigate(`/destinations/${d.id}`, { state: { sendSegment: { name: segmentName, count } } }),
  }));
  return <ActionMenu label="Send to…" size={size} items={items} />;
}

export function KpiRow({ children }) {
  return <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 16 }}>{children}</div>;
}

/* Plain list table — same look as the Connect preview table. */
export function SimpleTable({ columns, rows, empty = 'Nothing to show yet.' }) {
  const th = { ...TY.labelMd, fontFamily: DS.ff, color: DS.textSecondary, padding: '10px 16px', textAlign: 'left', background: DS.surfaceHeader, whiteSpace: 'nowrap' };
  const td = { ...TY.bodySm, fontFamily: DS.ff, color: DS.textDefault, padding: '10px 16px', borderTop: `1px solid ${DS.borderTableSep}`, verticalAlign: 'middle' };
  return (
    <div style={{ border: `1px solid ${DS.borderSection}`, borderRadius: DS.radiusLg, overflow: 'auto' }}>
      <table style={{ width: '100%', borderCollapse: 'collapse' }}>
        <thead><tr>{columns.map((c) => <th key={c.key} style={{ ...th, textAlign: c.align ?? 'left', width: c.width }}>{c.label}</th>)}</tr></thead>
        <tbody>
          {rows.length === 0 && <tr><td colSpan={columns.length} style={{ ...td, color: DS.textMuted }}>{empty}</td></tr>}
          {rows.map((r, i) => (
            <tr key={r.id ?? i}>
              {columns.map((c) => <td key={c.key} style={{ ...td, textAlign: c.align ?? 'left', whiteSpace: c.wrap ? 'normal' : 'nowrap' }}>{c.render ? c.render(r) : r[c.key]}</td>)}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
