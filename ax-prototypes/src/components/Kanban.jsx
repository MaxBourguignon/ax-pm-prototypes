/**
 * AX Design System — Kanban (KanbanColumn + KanbanCard)
 *
 * Built from the Figma file nIMtO7v8dDamI8b2vnMcRc, verified with
 * get_design_context 2026-11-16:
 *   Organisms/KanbanColumn  2071:40432  (320 wide)
 *     https://www.figma.com/design/nIMtO7v8dDamI8b2vnMcRc/Arenametrix-DS--WIP-?node-id=2071-40432
 *   Molecules/KanbanCard    2080:40722  (288 wide, State Default 2071:40353 / Hover 2103:41244)
 *   Assembled screen "Kanban Pipeline" 2071:40637 (columns side by side, gap 16,
 *   under the PageHeader)
 *
 * KanbanColumn
 *   Shell      surface/header #EFF4FF · radius 12 · overflow hidden · w 320
 *   AccentRail 4px, the `Gradient/Brand` paint style (DS.gradientBrand). FIXED —
 *              the DS has no per-column colour, so there is no prop for one.
 *   Header     padding 16/16/14 · gap 8 · title Title/Medium (titleMd) text/strong ·
 *              CountPill surface/muted, pill, px8 py2, Label/Medium text/secondary
 *   Divider    1px border/divider
 *   CardList   padding 16 · gap 12
 *   AddCardLink (optional) p8 · radius 8 · gap 6 · 16px plus + Label/Large in
 *              brand/on-surface
 *   Footer     (optional) divider + TotalRow p16, centred, titleMd brand/on-surface
 *
 * KanbanCard
 *   Shell      surface/canvas · radius 12 · padding 16 · gap 10 · NO border ·
 *              shadow/sm → shadow/md on hover
 *   LabelsRow  Atoms/Badge(s), gap 6
 *   TitleRow   Body/Medium/Bold — title in brand/on-surface (flex 1), amount in
 *              text/strong (nowrap), gap 8
 *   Description Body/Small/Regular (bodySm) text/muted
 *   MetaRow    gap 12; each item = 14px icon + Caption/Small (captionSm) text/muted, gap 4
 *   Assignee   Avatar Sm 24 in the brand tone + Label/Medium text/secondary, gap 8
 *   Hover      reveals an IconButton (Ghost, Sm 28, edit icon) absolutely placed
 *              top 12 / right 16 — it overlays, so the card height never changes.
 *
 * Usage
 *   <div style={{ display: 'flex', gap: 16, overflowX: 'auto', alignItems: 'flex-start' }}>
 *     <KanbanColumn title="1. First meeting" count={3} total="Total: €12,000" onAddCard={…}>
 *       <KanbanCard title="Danone sponsorship" amount="€97,500" assignee="Pierre Martin"
 *                   labels={[{ label: 'Priority', tone: 'warning' }]}
 *                   meta={[{ icon: Ico.Calendar, label: '28/03/2026', tone: 'danger' }]}
 *                   onClick={open} onEdit={edit} />
 *     </KanbanColumn>
 *   </div>
 *
 * ⚠ Deviations from the DS, flagged rather than silently added:
 *   - `meta[].tone: 'danger'` paints a meta item in feedback/error (icon + text).
 *     The DS meta row is always text/muted; pages need it for an overdue date.
 *   - The column hugs its content height (the DS frame is a fixed 1008 tall
 *     showcase). Width stays 320, overridable with `width`.
 *   - The DS's CardList carries a 1px left/right border in #EFF4FF — identical to
 *     the column fill, so invisible; not reproduced.
 *   - KanbanDropTarget (2111:465), KanbanInlineAdd (2111:467) and
 *     AssigneeDropdown (2111:464) are separate DS components and are NOT built
 *     here — no page needs them yet.
 */
import React from 'react';
import { DS, TY } from '../utils/designSystem';
import Ico from '../utils/icons';
import { IconBtn } from './Iconbtn';
import { Tooltip } from './Tooltip';
import { Avatar, Badge } from './Tag';

const COLUMN_W = 320;

/* ── KanbanColumn (Organisms/KanbanColumn 2071:40432) ───────────────────────── */
export function KanbanColumn({ title, count, total, onAddCard, addLabel = 'Add a card', width = COLUMN_W, children }) {
  const [addHover, setAddHover] = React.useState(false);
  const divider = <div style={{ height: 1, background: DS.borderDivider, flexShrink: 0 }} />;

  return (
    <section style={{
      width, flexShrink: 0, boxSizing: 'border-box',
      display: 'flex', flexDirection: 'column',
      background: DS.surfaceHeader, borderRadius: DS.radiusXl, overflow: 'hidden',
      fontFamily: DS.ff, textAlign: 'left',
    }}>
      {/* AccentRail — fixed brand gradient */}
      <div style={{ height: 4, flexShrink: 0, background: DS.gradientBrand }} />

      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '16px 16px 14px' }}>
        <span style={{ ...TY.titleMd, fontFamily: DS.ff, color: DS.textStrong, flex: '1 0 0', minWidth: 0 }}>
          {title}
        </span>
        {count != null && (
          <span style={{
            ...TY.labelMd, fontFamily: DS.ff, color: DS.textSecondary, flexShrink: 0,
            background: DS.surfaceMuted, borderRadius: DS.radiusPill, padding: '2px 8px', whiteSpace: 'nowrap',
          }}>
            {count}
          </span>
        )}
      </div>
      {divider}

      {/* CardList */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 12, padding: 16 }}>
        {children}
        {onAddCard && (
          <button
            type="button"
            onClick={onAddCard}
            onMouseEnter={() => setAddHover(true)}
            onMouseLeave={() => setAddHover(false)}
            style={{
              display: 'flex', alignItems: 'center', gap: 6, padding: 8, width: '100%',
              border: 'none', borderRadius: DS.radiusLg, cursor: 'pointer', textAlign: 'left',
              background: addHover ? DS.brandPrimarySubtle : 'transparent',
              ...TY.labelLg, fontFamily: DS.ff, color: DS.brandOnSurface,
              transition: `background ${DS.durFast} ${DS.ease}`,
            }}
          >
            <Ico.Plus s={16} c={DS.brandOnSurface} />
            {addLabel}
          </button>
        )}
      </div>

      {/* Footer — TotalRow */}
      {total != null && (
        <>
          {divider}
          <div style={{
            padding: 16, display: 'flex', justifyContent: 'center',
            ...TY.titleMd, fontFamily: DS.ff, color: DS.brandOnSurface, whiteSpace: 'nowrap',
          }}>
            {total}
          </div>
        </>
      )}
    </section>
  );
}

/* ── KanbanCard (Molecules/KanbanCard 2080:40722) ──────────────────────────── */
export function KanbanCard({
  title,
  amount,
  description,
  labels = [],    // [{ label, tone }] — Badge tones
  meta = [],      // [{ icon: Ico.Calendar, label, tone?: 'danger' }]
  assignee,       // full name — the Avatar computes the initials
  onClick,
  onEdit,
  editLabel = 'Edit',
}) {
  const [hover, setHover] = React.useState(false);
  const [focus, setFocus] = React.useState(false);
  const showEdit = !!onEdit && (hover || focus);
  // The edit button overlays the top-right corner; the first row keeps room for
  // it at all times so revealing it never reflows the card.
  const reserve = onEdit ? { paddingRight: 32 } : null;

  return (
    <div
      role={onClick ? 'button' : undefined}
      tabIndex={onClick ? 0 : undefined}
      onClick={onClick}
      onKeyDown={onClick ? (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onClick(); } } : undefined}
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => setHover(false)}
      onFocus={() => setFocus(true)}
      onBlur={(e) => { if (!e.currentTarget.contains(e.relatedTarget)) setFocus(false); }}
      style={{
        position: 'relative', width: '100%', boxSizing: 'border-box',
        display: 'flex', flexDirection: 'column', alignItems: 'flex-start', gap: 10, padding: 16,
        background: DS.surfaceCanvas, borderRadius: DS.radiusXl,
        boxShadow: hover ? DS.shadowMd : DS.shadowSm,
        cursor: onClick ? 'pointer' : 'default', outline: 'none',
        fontFamily: DS.ff, textAlign: 'left',
        transition: `box-shadow ${DS.durFast} ${DS.ease}`,
      }}
    >
      {labels.length > 0 && (
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, ...reserve }}>
          {labels.map((l, i) => <Badge key={i} tone={l.tone}>{l.label}</Badge>)}
        </div>
      )}

      <div style={{ display: 'flex', alignItems: 'flex-start', gap: 8, width: '100%', boxSizing: 'border-box',
                    ...(labels.length ? null : reserve) }}>
        <span style={{ ...TY.bodyMdBold, fontFamily: DS.ff, color: DS.brandOnSurface, flex: '1 0 0', minWidth: 0 }}>
          {title}
        </span>
        {amount != null && (
          <span style={{ ...TY.bodyMdBold, fontFamily: DS.ff, color: DS.textStrong, whiteSpace: 'nowrap', flexShrink: 0 }}>
            {amount}
          </span>
        )}
      </div>

      {description && (
        <span style={{ ...TY.bodySm, fontFamily: DS.ff, color: DS.textMuted }}>{description}</span>
      )}

      {meta.length > 0 && (
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12 }}>
          {meta.map((m, i) => {
            const Icon = m.icon;
            const c = m.tone === 'danger' ? DS.feedbackError : DS.textMuted;
            return (
              <span key={i} style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                {Icon && <Icon s={14} c={c} />}
                <span style={{ ...TY.captionSm, fontFamily: DS.ff, color: c, whiteSpace: 'nowrap' }}>{m.label}</span>
              </span>
            );
          })}
        </div>
      )}

      {assignee && (
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
          <Avatar name={assignee} size={24} tone="brand" />
          <span style={{ ...TY.labelMd, fontFamily: DS.ff, color: DS.textSecondary, whiteSpace: 'nowrap' }}>{assignee}</span>
        </span>
      )}

      {onEdit && (
        <span
          onClick={(e) => e.stopPropagation()}
          style={{
            position: 'absolute', top: 12, right: 16,
            opacity: showEdit ? 1 : 0, pointerEvents: showEdit ? 'auto' : 'none',
            transition: `opacity ${DS.durFast} ${DS.ease}`,
          }}
        >
          <Tooltip label={editLabel}>
            <IconBtn kind="Ghost" size="Sm" icon={<Ico.Edit />} aria-label={editLabel} onClick={onEdit} />
          </Tooltip>
        </span>
      )}
    </div>
  );
}

export default KanbanColumn;
