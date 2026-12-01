/**
 * Admin · Market filter — the checkbox chips with a count each + Check all,
 * shared by the public admin pages (Segmentation use cases, Field referential),
 * and reused for any checkbox-chip pick there (e.g. a field's groups; `label`).
 * Several can be ticked; none ticked means no filter. Without `counts` the
 * chips show no number (a form, not a filter); `disabled` greys them out;
 * `info` adds an info icon with that tooltip after the label.
 */
import React from 'react';
import { DS, TY } from '../../utils/designSystem';
import { Btn } from '../../components/Btn';
import { MenuCheckbox } from '../../components/MenuItem';
import { Tooltip } from '../../components/Tooltip';
import Ico from '../../utils/icons';

function MarketChip({ label, count, checked, onToggle, disabled }) {
  const [hover, setHover] = React.useState(false);
  return (
    <button type="button" role="checkbox" aria-checked={checked} onClick={onToggle} disabled={disabled}
      onMouseEnter={() => setHover(true)} onMouseLeave={() => setHover(false)}
      style={{
        display: 'inline-flex', alignItems: 'center', gap: 8, height: 36, padding: '0 12px',
        boxSizing: 'border-box', borderRadius: DS.radiusLg, cursor: disabled ? 'not-allowed' : 'pointer', fontFamily: DS.ff,
        opacity: disabled ? 0.5 : 1,
        background: checked ? DS.brandPrimarySubtle : hover && !disabled ? DS.surfaceSubtle : DS.surfaceCanvas,
        border: `1px solid ${checked ? DS.brandPrimary : DS.borderDefault}`,
        ...TY.bodyMd, color: count === undefined || count ? DS.textDefault : DS.textSecondary,
        transition: `background ${DS.durFast} ${DS.ease}, border-color ${DS.durFast} ${DS.ease}`,
      }}>
      <MenuCheckbox checked={checked} />
      <span>{label}</span>
      {count !== undefined && <span style={{ fontWeight: 600 }}>{count}</span>}
    </button>
  );
}

export default function MarketFilter({ markets, value, onChange, counts = {}, disabled = false, label = 'Markets', info }) {
  const all = value.length === markets.length;
  const toggle = (m) => onChange(value.includes(m) ? value.filter((x) => x !== m) : [...value, m]);
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
      <span style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
        <span style={{ ...TY.labelMd, fontFamily: DS.ff, color: DS.textStrong }}>{label}</span>
        {info && (
          <Tooltip label={info}>
            <span style={{ display: 'flex', flexShrink: 0 }} aria-label={info}><Ico.Info s={14} c={DS.textMuted} /></span>
          </Tooltip>
        )}
      </span>
      <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 8 }}>
        {markets.map((m) => (
          <MarketChip key={m} label={m} count={counts[m]} checked={value.includes(m)} onToggle={() => toggle(m)} disabled={disabled} />
        ))}
        <Btn type="Tertiary" disabled={disabled} onClick={() => onChange(all ? [] : [...markets])}>{all ? 'Uncheck all' : 'Check all'}</Btn>
      </div>
    </div>
  );
}
