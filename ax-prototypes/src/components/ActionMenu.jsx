/**
 * AX Design System — ActionMenu
 *
 * One trigger that opens a dropdown of actions. Closes on outside-click and on
 * selection. Hidden items are dropped; if none remain it renders nothing.
 *
 * The rows are the shared DS MenuItem (Molecules/MenuItem 554:2953), see
 * MenuItem.jsx — Kind=WithIcon when an item has an icon, Text otherwise. The
 * row sets the icon colour per state (text/secondary, brand when selected,
 * text/disabled), so the colour passed on `icon` is ignored. `danger` is a
 * local extension (Delete must not look like Duplicate).
 *
 * Trigger: pass `label` for a Secondary button with the ellipsis on its left
 * (the record header's "Options"); omit it for the bare ⋯ icon button used in
 * table rows.
 *
 *   <ActionMenu label="Options" items={[
 *     { label: 'Anonymize', icon: <Ico.User s={16} c={DS.textSecondary} />, onClick: anon },
 *     { label: 'Delete',    icon: <Ico.Trash s={16} c={DS.actionDanger} />, onClick: del, danger: true },
 *   ]} />
 *
 * Props: items [{ label, icon, onClick, danger, disabled, selected, hidden }],
 *        label, size ('Sm'|'Md'|'Lg', DS scale), width, align, icon,
 *        disabled (the whole menu — the trigger cannot be opened),
 *        disabledTooltip (why, shown on hover — Atoms/Tooltip 462:49).
 */
import React from 'react';
import { DS, TY } from '../utils/designSystem';
import Ico from '../utils/icons';
import IconBtn from './Iconbtn';
import { Btn } from './Btn';
import Tooltip from './Tooltip';
import { MenuItem } from './MenuItem';

export function ActionMenu({
  items = [],
  label,
  /* Passed straight to Btn/IconBtn, which own the DS size scale (Sm 28 / Md 36 /
     Lg 44) and its legacy aliases. This used to map 'Small'→Sm and EVERYTHING
     ELSE→Md, which silently made Lg impossible and duplicated a mapping the
     button components already do. */
  size = 'Sm',
  width = 240,
  align = 'right',
  icon,
  disabled = false,
  /* Why the menu is disabled, shown on hover. A disabled <button> dispatches no
     mouse events, so the trigger gets pointer-events: none and the Tooltip's
     own wrapper picks the hover up instead. */
  disabledTooltip,
}) {
  const [open, setOpen] = React.useState(false);
  const ref = React.useRef(null);
  React.useEffect(() => {
    const f = (e) => { if (ref.current && !ref.current.contains(e.target)) setOpen(false); };
    document.addEventListener('mousedown', f);
    return () => document.removeEventListener('mousedown', f);
  }, []);

  const visible = items.filter((it) => it && !it.hidden);
  if (!visible.length) return null;

  const trigger = label
    ? (
      <Btn
        type="Secondary"
        size={size}
        disabled={disabled}
        style={disabled && disabledTooltip ? { pointerEvents: 'none' } : undefined}
        iconLeft={icon || <Ico.Dots s={16} />}
        onClick={() => setOpen((o) => !o)}
      >
        {label}
      </Btn>
    ) : (
      <IconBtn
        kind="Outline"
        size={size}
        disabled={disabled}
        active={open}
        aria-label="Actions"
        title="Actions"
        icon={icon || <Ico.Dots s={16} c={DS.actionPrimary} />}
        onClick={() => setOpen((o) => !o)}
      />
    );

  const opener = disabled && disabledTooltip
    ? <Tooltip label={disabledTooltip}>{trigger}</Tooltip>
    : trigger;

  return (
    /* inline-FLEX, not inline-block: an inline-block wrapper sits on the text
       baseline, so it picks up the line box's descender space and the trigger
       ends up a few pixels taller than a plain Btn standing beside it. */
    <div ref={ref} style={{ position: 'relative', display: 'inline-flex' }}>
      {opener}
      {open && (
        <div style={{
          position: 'absolute', top: 'calc(100% + 4px)', [align]: 0, zIndex: 30, width,
          background: DS.surfaceCanvas, border: `1px solid ${DS.borderSection}`,
          borderRadius: DS.radiusLg, boxShadow: DS.shadowMd, padding: 6,
          display: 'flex', flexDirection: 'column', gap: 2,
        }}>
          {visible.map((it, i) => (
            <MenuItem
              key={i}
              label={it.label}
              icon={it.icon}
              danger={it.danger}
              disabled={it.disabled}
              selected={it.selected}
              onClick={() => { setOpen(false); it.onClick?.(); }}
            />
          ))}
        </div>
      )}
    </div>
  );
}

export default ActionMenu;
