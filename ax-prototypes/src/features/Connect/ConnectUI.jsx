/**
 * Connect — small shared building blocks for the Import wizard.
 *   Section / Note   re-exported from Loyalty (same DS section shell)
 *   SubBlock         titled block inside a wizard step (label + description + right slot)
 *   WizFooter        step footer: info text left, actions right, divider above
 *   Code             inline monospace token
 *   ProgressBar      thin DS progress track
 */
import React from 'react';
import { DS, TY } from '../../utils/designSystem';
export { Section, Note } from '../Loyalty/LoyaltyUI';

export function SubBlock({ title, sub, right, children }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12, paddingTop: 16, borderTop: `1px solid ${DS.borderDivider}` }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12 }}>
        <div>
          <div style={{ ...TY.bodyMdBold, fontFamily: DS.ff, color: DS.textStrong }}>{title}</div>
          {sub && <div style={{ ...TY.bodySm, fontFamily: DS.ff, color: DS.textSecondary, marginTop: 2 }}>{sub}</div>}
        </div>
        {right}
      </div>
      {children}
    </div>
  );
}

export function WizFooter({ info, children }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap', paddingTop: 16, borderTop: `1px solid ${DS.borderDivider}` }}>
      <span style={{ ...TY.bodySm, fontFamily: DS.ff, color: DS.textSecondary, flex: 1, minWidth: 200 }}>{info}</span>
      {children}
    </div>
  );
}

export function Code({ children }) {
  return (
    <code style={{ ...TY.monoMd, fontFamily: DS.ffm, color: DS.textSecondary, background: DS.surfaceSubtle,
                   borderRadius: DS.radiusMd, padding: '2px 6px', whiteSpace: 'nowrap' }}>
      {children}
    </code>
  );
}

export function ProgressBar({ pct, color = DS.actionPrimary, height = 6 }) {
  return (
    <div style={{ height, borderRadius: DS.radiusPill, background: DS.surfaceSubtle, overflow: 'hidden' }}>
      <div style={{ width: `${Math.min(100, pct)}%`, height: '100%', background: color, borderRadius: DS.radiusPill }} />
    </div>
  );
}
