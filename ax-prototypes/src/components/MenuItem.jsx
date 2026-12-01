/**
 * AX Design System — MenuItem + MenuSection
 * The one row used by every dropdown (ActionMenu, Select, MultiSelect, the
 * account menu, the views picker…). Don't draw menu rows locally — use this.
 *
 * MenuItem — Figma Molecules/MenuItem, component set 554:2953 (24 variants),
 * read with get_design_context 2026-10:
 *   h 40 · padding 10/12 · radius 4 · gap 8 · fills the panel width (DS 240)
 *   label Body/Medium/Regular 14/20, flex 1
 *
 *   State      fill                   label             icon / chevron
 *   Default    none                   text/default      text/secondary
 *   Hover      surface/subtle         text/default      text/secondary
 *   Selected   brand/primary-subtle   brand/on-surface  brand/on-surface
 *   Disabled   none                   text/disabled     text/disabled
 *
 *   Kind  Text              label only
 *         WithIcon          16px icon · label            (Download, Share)
 *         WithCheckbox      16px Atoms/Checkbox · label  (multi-select)
 *         WithRadio         16px Atoms/Radio · label     (exclusive choice)
 *         WithChevron       label · chevron              (opens a sub-menu)
 *         WithChevronValue  label · value in text/secondary · chevron
 *
 *   The kind is inferred from the props when not given: `checked` → checkbox,
 *   `icon` → WithIcon, `value` → WithChevronValue, else Text.
 *
 * ⚠ Local extensions, not in the DS:
 *   danger  label + icon in action/danger, hover feedback/danger-subtle — Delete
 *           must not look like Duplicate.
 *   meta    a trailing neutral Badge (a type glyph, a count…), used by Select.
 *   radio   the DS Selected radio row still draws an empty radio (the atom
 *           variant isn't wired); here the radio is checked when selected.
 *
 * MenuSection — Molecules/MenuSection 558:2960:
 *   HasLabel=false  8px above and below a full-width 1px border/divider rule
 *   HasLabel=true   pt 8 · px 12 · gap 8 · Label/Medium in text/secondary,
 *                   then the rule
 */
import React from 'react';
import { DS, TY } from '../utils/designSystem';
import Ico from '../utils/icons';
import { Badge } from './Tag';

// Atoms/Checkbox: 16 · radius 2 · 1.5px border/default. Exported for checkbox
// chips and other places that need the bare DS box without a label.
export function MenuCheckbox({ checked, disabled }) {
  const on = checked && !disabled;
  return (
    <span style={{
      width: 16, height: 16, flexShrink: 0, boxSizing: 'border-box', borderRadius: DS.radiusSm,
      display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
      background: on ? DS.brandPrimary : disabled ? DS.surfaceSubtle : DS.surfaceCanvas,
      border: on ? 'none' : `1.5px solid ${DS.borderDefault}`,
    }}>
      {on && <Ico.Check s={12} c={DS.textInverse} />}
    </span>
  );
}

// Atoms/Radio inside a menu row: 16 · round · 1.5px border/default.
function MenuRadio({ checked, disabled }) {
  const on = checked && !disabled;
  return (
    <span style={{
      width: 16, height: 16, flexShrink: 0, boxSizing: 'border-box', borderRadius: DS.radiusPill,
      display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
      background: DS.surfaceCanvas, border: `1.5px solid ${on ? DS.brandPrimary : DS.borderDefault}`,
    }}>
      {on && <span style={{ width: 8, height: 8, borderRadius: DS.radiusPill, background: DS.brandPrimary }} />}
    </span>
  );
}

export function MenuItem({
  kind,
  label,
  icon,
  value,
  checked,
  meta,
  selected = false,
  disabled = false,
  danger = false,
  title,
  onClick,
  onMouseDown,
}) {
  const [hover, setHover] = React.useState(false);
  const k = kind ?? (checked !== undefined ? 'WithCheckbox' : icon ? 'WithIcon' : value !== undefined ? 'WithChevronValue' : 'Text');
  // A ticked checkbox row is a selected row (DS WithCheckbox Selected).
  const isSelected = !disabled && (selected || (k === 'WithCheckbox' && !!checked));

  const fill = disabled ? 'transparent'
    : isSelected ? DS.brandPrimarySubtle
    : hover ? (danger ? DS.feedbackDangerSubtle : DS.surfaceSubtle)
    : 'transparent';
  const fg = disabled ? DS.textDisabled : danger ? DS.actionDanger : isSelected ? DS.brandOnSurface : DS.textDefault;
  const glyph = disabled ? DS.textDisabled : danger ? DS.actionDanger : isSelected ? DS.brandOnSurface : DS.textSecondary;

  return (
    <div
      role={k === 'WithCheckbox' ? 'menuitemcheckbox' : k === 'WithRadio' ? 'menuitemradio' : 'menuitem'}
      aria-disabled={disabled || undefined}
      aria-checked={k === 'WithCheckbox' || k === 'WithRadio' ? !!(checked ?? selected) : undefined}
      title={title}
      onClick={disabled ? undefined : onClick}
      onMouseDown={disabled ? undefined : onMouseDown}
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => setHover(false)}
      style={{
        display: 'flex', alignItems: 'center', gap: 8, flexShrink: 0,
        height: 40, padding: '10px 12px', boxSizing: 'border-box',
        borderRadius: DS.radiusMd, background: fill,
        cursor: disabled ? 'not-allowed' : 'pointer',
        ...TY.bodyMd, fontFamily: DS.ff, color: fg,
        transition: `background ${DS.durFast} ${DS.ease}`,
      }}
    >
      {k === 'WithIcon' && icon && (
        <span style={{ display: 'flex', flexShrink: 0 }}>
          {React.cloneElement(icon, { s: 16, c: glyph })}
        </span>
      )}
      {k === 'WithCheckbox' && <MenuCheckbox checked={!!checked} disabled={disabled} />}
      {k === 'WithRadio' && <MenuRadio checked={checked ?? selected} disabled={disabled} />}

      <span style={{ flex: '1 0 0', minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
        {label}
      </span>

      {meta != null && <Badge tone="neutral">{meta}</Badge>}
      {k === 'WithChevronValue' && (
        <span style={{ flexShrink: 0, whiteSpace: 'nowrap', color: DS.textSecondary }}>{value}</span>
      )}
      {(k === 'WithChevron' || k === 'WithChevronValue') && <Ico.ArrowRightSmall s={16} c={glyph} />}
    </div>
  );
}

export function MenuSection({ label }) {
  if (label == null) {
    return (
      <div style={{ padding: '8px 0', flexShrink: 0 }}>
        <div style={{ height: 1, background: DS.borderDivider }} />
      </div>
    );
  }
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 8, padding: '8px 12px 0', boxSizing: 'border-box', flexShrink: 0 }}>
      {typeof label === 'string'
        ? <span style={{ ...TY.labelMd, fontFamily: DS.ff, color: DS.textSecondary }}>{label}</span>
        : label}
      <div style={{ height: 1, background: DS.borderDivider }} />
    </div>
  );
}

export default MenuItem;
