/**
 * Segment builder — the segmentation engine UI shared by the Contacts page and
 * the admin Segmentation use cases editor. FilterBlock is one AND/OR block of
 * anchor + refinement rows; SegmentBuilder is the whole controlled editor
 * (blocks + the "Add a filter" modal) for pages that only need the criteria.
 */
import { useState } from "react";
import AddFilterModal from "../AddFilterModal";
import { DS, TY } from "../../../utils/designSystem";
import Ico from '../../../utils/icons';
import { Btn } from '../../../components/Btn';
import IconBtn from "../../../components/Iconbtn";
import Select from '../../../components/Select';
import MultiSelect from '../../../components/MultiSelect';
import {
  CHANNEL_SCOPES, getRefinementFields, OBJECT_ANCHORS, getAnchorConfig,
  makeDefaultAnchorFilter, ANCHOR_OPS, uid, noValue, getObj, getField, getOps, makeBlock,
} from "./segmentModel";

// 7. OBJ ICON
// ─────────────────────────────────────────────────────────────────────────────

const ObjIcon = ({ id, s = 13 }) => {
  const obj = getObj(id);
  const p = { s, c: obj.text };
  const map = {
    contact: <Ico.User          {...p} />,
    consumptions: <Ico.Card          {...p} />,
    ticket: <Ico.Ticket        {...p} />,
    order: <Ico.Cart          {...p} />,
    subscription: <Ico.Subscriptions {...p} />,
    registration: <Ico.Calendar      {...p} />,
    campaign: <Ico.Mail          {...p} />,
    consent: <Ico.Eye           {...p} />,
    accessControl: <Ico.AccessControl {...p} />,
  };
  return map[id] ?? <Ico.User {...p} />;
};

// ─────────────────────────────────────────────────────────────────────────────
// 8. HOOKS
// ─────────────────────────────────────────────────────────────────────────────


// ─────────────────────────────────────────────────────────────────────────────
// 9. PRIMITIVES
// ─────────────────────────────────────────────────────────────────────────────


// ─────────────────────────────────────────────────────────────────────────────
// 10. PORTAL DROPDOWN
// ─────────────────────────────────────────────────────────────────────────────


// Matches the shared Select's panel: surfaceCanvas · borderDefault · radiusLg ·
// shadowSm, with 4px padding so MenuItem rows keep their radius clear of the edge.


// ─────────────────────────────────────────────────────────────────────────────
// 11. OP PICKER
// ─────────────────────────────────────────────────────────────────────────────

// Operator picker — the shared DS Select. `portal` because it opens inside the
// scrolling segment builder and would otherwise clip.
const OpPicker = ({ ops, value, onChange, minWidth = 240 }) => (
  <Select
    portal
    minWidth={minWidth}
    width={minWidth}
    value={value}
    onChange={onChange}
    placeholder="—"
    options={ops.map((o) => ({ value: o.v, label: o.l }))}
  />
);

// ─────────────────────────────────────────────────────────────────────────────
// 12. VAL INPUT
// ─────────────────────────────────────────────────────────────────────────────

const N_TIMELINE_OPS = ["last_n_time", "next_n_time", "more_than_n_time_ago", "since_n_time_ago", "in_time", "exactly_n_time_ago"];
const isNTimeline = (op) => N_TIMELINE_OPS.includes(op);
const isBetween = (op) => op === "between";
const parseNTimeline = (val) => { if (!val) return { n: "1", unit: "days" }; const [n, unit] = String(val).split("|"); return { n: n || "1", unit: unit || "days" }; };
const formatNTimeline = (n, unit) => `${n}|${unit}`;
const parseBetween = (val) => { if (!val) return { a: "", b: "" }; const [a, b] = String(val).split("|"); return { a: a || "", b: b || "" }; };
const formatBetween = (a, b) => `${a}|${b}`;

const ValInput = ({ field, value, op, onChange }) => {
  const [focused, setFocused] = useState(false);
  const [focusedB, setFocusedB] = useState(false);
  const UNITS = [{ v: "days", l: "days" }, { v: "months", l: "months" }, { v: "years", l: "years" }];
  const inputBase = { height: 36, padding: "0 12px", borderRadius: DS.radiusLg, background: DS.surfaceSubtle, fontFamily: DS.ff, fontSize: 13, color: DS.textStrong, outline: "none", transition: "border-color .15s" };

  if (isNTimeline(op)) {
    const { n, unit } = parseNTimeline(value);
    return (
      <div style={{ display: "flex", alignItems: "center", gap: 6, flexShrink: 0 }}>
        <input type="number" min="1" value={n}
          onChange={e => onChange(formatNTimeline(e.target.value, unit))}
          onFocus={() => setFocused(true)} onBlur={() => setFocused(false)}
          style={{ ...inputBase, minWidth: 80, width: 80, border: `1px solid ${focused ? DS.actionPrimary : DS.borderDefault}`, background: DS.surfaceCanvas }} />
        <Select
          portal
          minWidth={130}
          width={130}
          value={unit || "days"}
          options={UNITS.map(u => ({ value: u.v, label: u.l }))}
          onChange={(v) => onChange(formatNTimeline(n, v))}
        />
      </div>
    );
  }

  if (isBetween(op)) {
    const { a, b } = parseBetween(value);
    const isDate = field.type === "date";
    return (
      <div style={{ display: "flex", alignItems: "center", gap: 6, flexShrink: 0 }}>
        <input type={isDate ? "date" : "number"} value={a}
          onChange={e => onChange(formatBetween(e.target.value, b))}
          onFocus={() => setFocused(true)} onBlur={() => setFocused(false)}
          placeholder={isDate ? "" : "Min"}
          style={{ ...inputBase, minWidth: isDate ? 170 : 120, width: isDate ? 170 : 120, border: `1px solid ${focused ? DS.actionPrimary : DS.borderDefault}`, background: DS.surfaceCanvas }} />
        <span style={{ fontSize: 12, color: DS.textMuted, fontFamily: DS.ff, flexShrink: 0 }}>and</span>
        <input type={isDate ? "date" : "number"} value={b}
          onChange={e => onChange(formatBetween(a, e.target.value))}
          onFocus={() => setFocusedB(true)} onBlur={() => setFocusedB(false)}
          placeholder={isDate ? "" : "Max"}
          style={{ ...inputBase, minWidth: isDate ? 170 : 120, width: isDate ? 170 : 120, border: `1px solid ${focusedB ? DS.actionPrimary : DS.borderDefault}`, background: DS.surfaceCanvas }} />
      </div>
    );
  }

  /* List and text fields take several values — "is Buyer or Beneficiary",
     "event is A or B". A list field picks from its choices; a text field has no
     fixed list, so its values are typed in. Presets still store a plain string,
     hence the normalisation. */
  if (field.type === "enum" || field.type === "string") {
    const values = Array.isArray(value) ? value : value ? [value] : [];
    return (
      <MultiSelect
        minWidth={240}
        width={240}
        value={values}
        placeholder={field.type === "enum" ? "Choose…" : "Values…"}
        options={(field.choices ?? []).map(c => ({ value: c, label: c }))}
        creatable={field.type === "string"}
        onChange={onChange}
      />
    );
  }

  if (field.type === "date") {
    return (
      <input type="date" value={value} onChange={e => onChange(e.target.value)}
        onFocus={() => setFocused(true)} onBlur={() => setFocused(false)}
        style={{ ...inputBase, minWidth: 180, border: `1px solid ${focused ? DS.actionPrimary : DS.borderDefault}`, background: DS.surfaceCanvas }} />
    );
  }

  return (
    <input value={value} onChange={e => onChange(e.target.value)}
      placeholder={field.type === "number" ? "0" : "Value…"}
      onFocus={() => setFocused(true)} onBlur={() => setFocused(false)}
      style={{ ...inputBase, minWidth: 240, border: `1px solid ${focused ? DS.actionPrimary : DS.borderDefault}`, background: DS.surfaceCanvas }} />
  );
};

// ─────────────────────────────────────────────────────────────────────────────
// 13. FIELD PICKER DROPDOWN (shared by FilterRow and ContextualFieldPicker)
// Single consistent UI: no search bar, neutral100 hover, blue100 when active.
// ─────────────────────────────────────────────────────────────────────────────

// Type glyph shown as the trailing `meta` pill on each field option.
const TYPE_GLYPH = { string: "Aa", number: "#", enum: "≡", date: "cal" };
// Users pick a filter by its name only: one flat list, no section headings.
// A category's main filters (`top`) come first in their order, the rest A to Z.
const fieldOptions = (fields) =>
  [...fields].sort((a, b) => (a.top ?? 99) - (b.top ?? 99) || a.label.localeCompare(b.label))
    .map((f) => ({ value: f.id, label: f.label, meta: TYPE_GLYPH[f.type] ?? "?" }));

// The object badge used as the Select panel's MenuSection label. The icon and
// per-object accent are data-driven (DATA_OBJECTS), so they aren't DS tokens.
const ObjHeaderLabel = ({ objId }) => {
  const obj = getObj(objId);
  return (
    <span style={{ display: "flex", alignItems: "center", gap: 6 }}>
      <span style={{ width: 16, height: 16, borderRadius: DS.radiusSm, background: obj.surface, border: `1px solid ${obj.border}`, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
        <ObjIcon id={obj.id} s={10} />
      </span>
      <span style={{ ...TY.labelMd, color: obj.text, fontFamily: DS.ff }}>{obj.label}</span>
    </span>
  );
};


// ─────────────────────────────────────────────────────────────────────────────
// 14. ANCHOR ROW
// ─────────────────────────────────────────────────────────────────────────────

const AnchorRow = ({ objId, filter, onPatch, onRemove }) => {
  const anchorDef = OBJECT_ANCHORS[objId];
  const obj = getObj(objId);
  const [numFocused, setNumFocused] = useState(false);

  if (!anchorDef) return null;

  const currentLevel = filter.anchorLevel ?? anchorDef.defaultLevel;
  const currentPolarity = filter.anchorPolarity ?? "positive";
  const currentScope = filter.channelScope ?? "all";
  const isPositive = currentPolarity === "positive";
  const isConsumptions = objId === "consumptions";
  const hasMultipleLevels = Object.keys(anchorDef.levels).length > 1;
  const config = getAnchorConfig(objId, currentLevel, currentPolarity);
  if (!config) return null;


  const selectLevelOption = (levelId, polarity) => {
    const target = anchorDef.levels[levelId][polarity];
    onPatch({
      fieldId: target.fieldId,
      op: isPositive ? filter.op : target.op,
      val: isPositive ? filter.val : target.val,
      anchorLevel: levelId,
      anchorPolarity: polarity,
    });
  };

  return (
    <div style={{ display: "flex", alignItems: "center", gap: 6, padding: "2px 0", flexWrap: "wrap" }}>

      {/* Level + polarity — grouped DS Select. Options are "<levelId>|<polarity>";
          each level becomes a MenuSection group when there's more than one. */}
      <Select
        portal
        minWidth={260}
        value={`${currentLevel}|${currentPolarity}`}
        options={Object.entries(anchorDef.levels).flatMap(([levelId, levelDef]) =>
          [["positive", levelDef.positive], ["negative", levelDef.negative]].map(([pol, def]) => ({
            value: `${levelId}|${pol}`,
            label: def.label,
            group: hasMultipleLevels
              ? ({ purchase: "By purchase", ticket: "By ticket", product: "By product", subscription: "By subscription",
                   registration: "By registration", activity: "By activity" }[levelId] ?? levelId)
              : undefined,
          })),
        )}
        onChange={(v) => { const [levelId, pol] = v.split("|"); selectLevelOption(levelId, pol); }}
        trigger={({ open, toggle }) => (
          <button onClick={toggle}
            style={{ display: "inline-flex", alignItems: "center", gap: 8, height: 36, padding: "0 12px", boxSizing: "border-box", borderRadius: DS.radiusLg, background: obj.surface, border: `1.5px solid ${obj.border}`, cursor: "pointer", fontFamily: DS.ff, ...TY.labelMd, color: obj.text, whiteSpace: "nowrap", boxShadow: open ? `0 0 0 2px ${obj.border}66` : "none", transition: "box-shadow .15s" }}>
            <ObjIcon id={objId} s={14} />
            {config.label}
            {open ? <Ico.ArrowUpSmall s={16} c={obj.text} /> : <Ico.ArrowDownSmall s={16} c={obj.text} />}
          </button>
        )}
      />

      {/* Channel scope (consumptions only) */}
      {isConsumptions && (
        <Select
          portal
          minWidth={200}
          width={200}
          value={currentScope}
          options={CHANNEL_SCOPES.map(s => ({ value: s.id, label: s.label }))}
          onChange={(v) => onPatch({ channelScope: v })}
        />
      )}

      {/* Operator + count value (positive polarity only) */}
      {isPositive && (
        <>
          <Select
            portal
            minWidth={140}
            width={140}
            value={filter.op}
            options={ANCHOR_OPS.map(op => ({ value: op.v, label: op.l }))}
            onChange={(v) => onPatch({ op: v })}
          />
          <input type="number" min="0" value={filter.val}
            onChange={e => onPatch({ val: e.target.value })}
            onFocus={() => setNumFocused(true)} onBlur={() => setNumFocused(false)}
            style={{ height: 36, padding: "0 10px", borderRadius: DS.radiusLg, width: 72, border: `1px solid ${numFocused ? DS.actionPrimary : DS.borderDefault}`, background: DS.surfaceCanvas, fontFamily: DS.ff, fontSize: 13, color: DS.textStrong, outline: "none", transition: "border-color .15s" }} />
        </>
      )}

      <IconBtn type="Tertiary" size="sm" icon={<Ico.Cross s={16} c={DS.textMuted} />} onClick={onRemove} />
    </div>
  );
};

// ─────────────────────────────────────────────────────────────────────────────
// 15. FILTER ROW — uses shared FieldPickerDropdown
// ─────────────────────────────────────────────────────────────────────────────

const FilterRow = ({ filter, onPatch, onRemove, anchorLevel, channelScope }) => {
  const availableFields = getRefinementFields(filter.objId, anchorLevel, channelScope);
  const field = availableFields.find(f => f.id === filter.fieldId) ?? availableFields[0] ?? getField(filter.objId, filter.fieldId);
  const ops = getOps(filter.objId, filter.fieldId);
  const isNoVal = noValue(filter.op);

  return (
    <div style={{ display: "flex", alignItems: "center", gap: 6, padding: "4px 0" }}>
      {/* Field picker — shared DS Select (portal: opens inside the scrolling builder) */}
      <Select
        portal
        minWidth={240}
        width={200}
        value={filter.fieldId}
        header={<ObjHeaderLabel objId={filter.objId} />}
        options={fieldOptions(availableFields)}
        onChange={(fid) => {
          const newOps = getOps(filter.objId, fid);
          onPatch({ fieldId: fid, op: newOps[0].v, val: "" });
        }}
      />

      <OpPicker ops={ops} value={filter.op} onChange={(op) => onPatch({ op, val: "" })} />

      {isNoVal
        ? <div style={{ height: 36, minWidth: 80, padding: "0 12px", borderRadius: DS.radiusLg, border: `1px dashed ${DS.borderDefault}`, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 12, color: DS.textMuted, fontFamily: DS.ff }}>—</div>
        : <ValInput field={field} value={filter.val} op={filter.op} onChange={(val) => onPatch({ val })} />
      }

      <IconBtn type="Tertiary" size="sm" icon={<Ico.Cross s={16} c={DS.textMuted} />} onClick={onRemove} />
    </div>
  );
};

// ─────────────────────────────────────────────────────────────────────────────
// 16. CONTEXTUAL FIELD PICKER — uses shared FieldPickerDropdown
// ─────────────────────────────────────────────────────────────────────────────

const ContextualFieldPicker = ({ objId, onAdd, anchorLevel, channelScope = "all" }) => {
  const obj = getObj(objId);
  const fields = getRefinementFields(objId, anchorLevel, channelScope);

  // Same DS Select panel as every other picker; only the opener differs — this
  // one is an "add" affordance, not a value box, so it uses Select's `trigger`
  // escape hatch (Btn Sm geometry + the per-object accent).
  return (
    <Select
      portal
      minWidth={240}
      value={null}
      header={<ObjHeaderLabel objId={objId} />}
      options={fieldOptions(fields)}
      onChange={(fid) => {
        const ops = getOps(objId, fid);
        onAdd({ id: uid(), objId, fieldId: fid, op: ops[0].v, val: "", isAnchor: false });
      }}
      trigger={({ open, toggle }) => (
        <button onClick={toggle}
          onMouseEnter={e => { e.currentTarget.style.background = obj.surface; }}
          onMouseLeave={e => { e.currentTarget.style.background = "transparent"; }}
          style={{ display: "inline-flex", alignItems: "center", gap: 8, height: 28, padding: "0 8px", boxSizing: "border-box", borderRadius: DS.radiusLg, border: `1px solid ${obj.border}`, background: open ? obj.surface : "transparent", cursor: "pointer", fontFamily: DS.ff, ...TY.labelMd, color: obj.text, transition: "all .12s", whiteSpace: "nowrap" }}>
          <Ico.Plus s={14} c={obj.text} />
          Refine {obj.label.toLowerCase()}
        </button>
      )}
    />
  );
};

// ─────────────────────────────────────────────────────────────────────────────
// 17. FILTER BLOCK
// ─────────────────────────────────────────────────────────────────────────────

const groupFiltersByObj = (filters) => {
  const groups = [];
  filters.forEach((f) => {
    const last = groups[groups.length - 1];
    if (!f.isAnchor && last && last.objId === f.objId) { last.filters.push(f); }
    else { groups.push({ objId: f.objId, filters: [f] }); }
  });
  return groups;
};

/* The AND marker between filters and between object groups. The mockup draws it
   as a bare grey token — no border, no connector line into it; the indentation
   already says what belongs to what. */
const LOGIC_CHIP = {
  fontSize: 10, fontWeight: 600, letterSpacing: ".08em", fontFamily: DS.ff,
  color: DS.textMuted, background: DS.surfaceSubtle,
  padding: "2px 7px", borderRadius: DS.radiusMd,
};

export const FilterBlock = ({ block, idx, topLogic, onTopLogicChange, onPatchBlock, onRemoveBlock, onOpenFilterModal, onAddBlock, isLastBlock }) => {
  const patchFilter = (fid, patch) => onPatchBlock({ filters: block.filters.map((f) => f.id === fid ? { ...f, ...patch } : f) });
  const removeFilter = (fid) => onPatchBlock({ filters: block.filters.filter((f) => f.id !== fid) });

  const addToGroup = (objId, newFilter) => {
    onPatchBlock((prev) => {
      const filters = [...(prev?.filters ?? block.filters)];
      let lastIdx = -1;
      filters.forEach((f, i) => { if (f.objId === objId && !f.isAnchor) lastIdx = i; });
      if (lastIdx === -1) filters.forEach((f, i) => { if (f.objId === objId) lastIdx = i; });
      filters.splice(lastIdx + 1, 0, newFilter);
      return { filters };
    });
  };

  const groups = groupFiltersByObj(block.filters);

  return (
    <div>
      {idx > 0 && (
        <div style={{ display: "flex", alignItems: "center", gap: 8, margin: "10px 0" }}>
          {/* Segmented control: a 2px track holding two pills, each a flex box so
              the label centres on its own metrics. The previous one stretched its
              buttons with height:100% inside a bordered 26px box, which left the
              10px labels sitting off-centre, and its hard blue fill shouted next
              to the quiet AND chips used everywhere else in the builder. */}
          <div style={{
            display: "inline-flex", alignItems: "center", gap: 2, padding: 2,
            borderRadius: DS.radiusLg, background: DS.surfaceSubtle, flexShrink: 0,
          }}>
            {["AND", "OR"].map(opt => {
              const active = topLogic === opt;
              return (
                <button key={opt} type="button" onClick={() => onTopLogicChange(opt)}
                  style={{
                    display: "inline-flex", alignItems: "center", justifyContent: "center",
                    height: 20, padding: "0 10px", border: "none", borderRadius: DS.radiusMdPlus,
                    background: active ? DS.brandPrimary : "transparent",
                    color: active ? DS.textOnBrand : DS.textMuted,
                    fontSize: 10, fontWeight: 600, letterSpacing: ".08em", fontFamily: DS.ff,
                    cursor: "pointer", transition: `background ${DS.durFast} ${DS.ease}, color ${DS.durFast} ${DS.ease}`,
                  }}>
                  {opt}
                </button>
              );
            })}
          </div>
          <span style={{ ...TY.captionSm, color: DS.textMuted, fontFamily: DS.ff }}>between groups</span>
        </div>
      )}

      {/* The block keeps an outline so several groups stay tellable apart — but
          only the outline: the header rule, the object rails and the dashed rule
          above "Add a filter" are all gone, so the box is the one piece of
          chrome doing that job. */}
      <div style={{ border: `1px solid ${DS.borderDefault}`, borderRadius: DS.radiusLg, padding: "8px 16px 14px" }}>
        {/* Group header */}
        <div style={{ display: "flex", alignItems: "center", gap: 8, padding: "2px 0 4px" }}>
          <span style={{ fontSize: 11, fontWeight: 700, color: DS.actionPrimary, fontFamily: DS.ff, letterSpacing: ".04em" }}>
            GROUP {idx + 1}
          </span>
          <div style={{ marginLeft: "auto" }}>
            <IconBtn size="sm" type="Tertiary" icon={<Ico.Cross s={16} c={DS.textMuted} />} onClick={onRemoveBlock} />
          </div>
        </div>

        {/* Empty state */}
        {block.filters.length === 0 && (
          <div style={{ padding: "16px 0", textAlign: "center" }}>
            <p style={{ margin: "0 0 10px", fontSize: 12, color: DS.textMuted, fontFamily: DS.ff }}>
              No filters yet — choose an object and use case to get started.
            </p>
            <Btn size="sm" type="Secondary" label="Add a filter" iconLeft={<Ico.Plus s={12} c={DS.actionPrimary} />} onClick={() => onOpenFilterModal(block.id)} />
          </div>
        )}

        {/* Filter groups */}
        {block.filters.length > 0 && (
          <div style={{ padding: "4px 0 0" }}>
            {groups.map((group, gi) => {
              const obj = getObj(group.objId);
              const isContact = group.objId === "contact";
              const hasAnchor = !!OBJECT_ANCHORS[group.objId];
              const anchorFilter = group.filters.find(f => f.isAnchor);
              const refinements = group.filters.filter(f => !f.isAnchor);
              const filtersToRender = isContact ? group.filters : refinements;
              const anchorLevel = anchorFilter?.anchorLevel ?? OBJECT_ANCHORS[group.objId]?.defaultLevel;
              const channelScope = anchorFilter?.channelScope ?? "all";

              return (
                <div key={anchorFilter ? anchorFilter.id : group.objId + gi}>
                  {gi > 0 && (
                    <div style={{ display: "flex", alignItems: "center", margin: "10px 0" }}>
                      <span style={LOGIC_CHIP}>AND</span>
                    </div>
                  )}

                  <div>
                    {/* Anchor */}
                    {!isContact && hasAnchor && anchorFilter && (
                      <AnchorRow
                        objId={group.objId} filter={anchorFilter}
                        onPatch={(patch) => patchFilter(anchorFilter.id, patch)}
                        onRemove={() => removeFilter(anchorFilter.id)}
                      />
                    )}

                    {/* Refinements. ONE rail ties them back to their anchor: it
                        runs down the refinements only — the anchor is what it
                        points at, so wrapping the anchor in it too (as the outer
                        rail used to) said the same thing twice. */}
                    {filtersToRender.length > 0 && (
                      <div style={{
                        marginLeft: (!isContact && hasAnchor) ? 8 : 0,
                        marginTop: (!isContact && hasAnchor) ? 2 : 0,
                        borderLeft: (!isContact && hasAnchor) ? `3px solid ${obj.border}` : "none",
                        paddingLeft: (!isContact && hasAnchor) ? 13 : 0,
                      }}>
                        {filtersToRender.map((filter, fi) => (
                          <div key={filter.id}>
                            {fi > 0 && (
                              <div style={{ display: "flex", alignItems: "center", margin: "6px 0" }}>
                                <span style={LOGIC_CHIP}>AND</span>
                              </div>
                            )}
                            <FilterRow
                              filter={filter} anchorLevel={anchorLevel} channelScope={channelScope}
                              onPatch={(patch) => patchFilter(filter.id, patch)}
                              onRemove={() => removeFilter(filter.id)}
                            />
                          </div>
                        ))}
                      </div>
                    )}

                    {/* Refine button */}
                    <div style={{ marginTop: 4, marginLeft: (!isContact && hasAnchor) ? 24 : 0 }}>
                      <ContextualFieldPicker
                        objId={group.objId} anchorLevel={anchorLevel} channelScope={channelScope}
                        onAdd={(newFilter) => addToGroup(group.objId, newFilter)}
                      />
                    </div>
                  </div>
                </div>
              );
            })}

            <div style={{ marginTop: 8 }}>
              <Btn size="sm" type="Tertiary" iconLeft={<Ico.Plus s={11} c={DS.actionPrimary} />} onClick={() => onOpenFilterModal(block.id)}>Add a filter</Btn>
            </div>
          </div>
        )}
      </div>

      {isLastBlock && (
        // No rule here: the block's own outline already closes the group, so a
        // separator under it drew the same boundary twice.
        <div style={{ marginTop: 10, paddingLeft: 2 }}>
          <Btn size="sm" type="Tertiary" iconLeft={<Ico.Plus s={11} c={DS.actionPrimary} />} onClick={onAddBlock}>Add a group of filters</Btn>
        </div>
      )}
    </div>
  );
};

/* The whole engine as a controlled editor: `value` is a segment, `onChange`
   gets the next one. Same blocks, rows and "Add a filter" modal as the Contacts
   page builder — without the page's search / list actions. */
export function SegmentBuilder({ value, onChange }) {
  const [modalBlockId, setModalBlockId] = useState(null);
  const blocks = value?.blocks ?? [];
  const topLogic = value?.topLogic ?? "AND";
  const setBlocks = (fn) => onChange({ topLogic, blocks: fn(blocks) });
  const patchBlock = (id, p) => setBlocks((bs) => bs.map((b) => (b.id === id ? { ...b, ...(typeof p === "function" ? p(b) : p) } : b)));

  const startBlock = () => {
    const b = makeBlock();
    setBlocks((bs) => [...bs, b]);
    setModalBlockId(b.id);
  };

  const onSelect = (uc) => {
    const rawFilters = uc.filters
      ? uc.filters.map((f) => ({ id: uid(), ...f }))
      : (() => {
        const anchor = makeDefaultAnchorFilter(uc.filter?.objId, uid);
        return anchor ? [anchor] : [{ id: uid(), ...uc.filter, isAnchor: false }];
      })();
    setBlocks((bs) => bs.map((b) => (b.id === modalBlockId ? { ...b, filters: [...b.filters, ...rawFilters] } : b)));
  };

  return (
    <div style={{ display: "flex", flexDirection: "column" }}>
      {blocks.length === 0 ? (
        <div style={{
          display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12, padding: 16,
          border: `1px dashed ${DS.borderField}`, borderRadius: DS.radiusLg, background: DS.surfaceSubtle,
        }}>
          <span style={{ ...TY.bodyMd, fontFamily: DS.ff, color: DS.textDefault }}>
            No criteria yet. Start with a filter, as in the Contacts segmentation engine.
          </span>
          <Btn type="Secondary" iconLeft={<Ico.Plus />} onClick={startBlock}>Add a filter</Btn>
        </div>
      ) : blocks.map((block, i) => (
        <FilterBlock
          key={block.id} block={block} idx={i}
          topLogic={topLogic} onTopLogicChange={(l) => onChange({ topLogic: l, blocks })}
          onPatchBlock={(p) => patchBlock(block.id, p)}
          onRemoveBlock={() => setBlocks((bs) => bs.filter((b) => b.id !== block.id))}
          onOpenFilterModal={setModalBlockId}
          isLastBlock={i === blocks.length - 1}
          isOnlyBlock={blocks.length === 1}
          onAddBlock={startBlock}
        />
      ))}
      <AddFilterModal open={modalBlockId != null} onClose={() => setModalBlockId(null)} onSelect={onSelect} />
    </div>
  );
}
