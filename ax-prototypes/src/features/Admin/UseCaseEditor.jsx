/**
 * AX Prototypes — Segmentation use case editor (Admin)
 * Routes: /admin/use-cases/new · /admin/use-cases/edit?id=…
 *
 * A full page rather than a modal: the criteria are built with the real
 * segmentation engine (the Contacts page builder, which opens its own "Add a
 * filter" modal), and that needs the width.
 *
 *   Details    name · description · visibility (Public / Tenant) · markets
 *   Criteria   two ways to write the same segment JSON:
 *                Segmentation engine  the Contacts builder, unchanged
 *                JSON                 paste / edit the segment directly,
 *                                     validated against the filter catalogue
 *              Switching tabs converts both ways; an invalid JSON blocks the
 *              switch back and the save, and says what is wrong.
 */
import React from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { DS, TY } from '../../utils/designSystem';
import PageHeader from '../../components/PageHeader';
import { Btn } from '../../components/Btn';
import { Field } from '../../components/Field';
import MultiSelect from '../../components/MultiSelect';
import { Radio } from '../../components/Controls';
import Tabs from '../../components/Tabs';
import { Section, Note } from '../Loyalty/LoyaltyUI';
import { SegmentBuilder } from '../Contacts/segment/SegmentBuilder';
import {
  MARKETS, SCOPES, CURRENT_TENANT, emptySegment, segmentToJson, parseSegmentJson,
  getUseCase, saveUseCase,
} from './useCasesAdminMock';

const clone = (x) => JSON.parse(JSON.stringify(x));
const hasFilters = (seg) => (seg?.blocks ?? []).some((b) => b.filters.length);

function Label({ children, required, right }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, minHeight: 20 }}>
      <span style={{ ...TY.labelMd, fontFamily: DS.ff, color: DS.textStrong }}>
        {children}{required && <span style={{ color: DS.feedbackDanger }}> *</span>}
      </span>
      {right}
    </div>
  );
}

const ErrorText = ({ children }) => (
  <span style={{ ...TY.labelMd, fontFamily: DS.ff, color: DS.feedbackDanger }}>{children}</span>
);

export default function UseCaseEditor() {
  const navigate = useNavigate();
  const { search, state } = useLocation();
  const editId = new URLSearchParams(search).get('id');
  const source = getUseCase(editId ?? state?.duplicateOf);

  const [d, setD] = React.useState(() => {
    if (source) {
      const base = clone(source);
      return editId ? base : { ...base, id: null, name: `${base.name} (copy)`, usage: 0 };
    }
    return {
      id: null, name: '', description: '', segment: emptySegment(), usage: 0, enabled: true,
      scope: state?.scope ?? 'public', markets: state?.markets ?? [],
    };
  });
  const set = (patch) => setD((x) => ({ ...x, ...patch }));

  const [mode, setMode] = React.useState('builder');
  const [json, setJson] = React.useState('');
  const [jsonError, setJsonError] = React.useState(null);
  const [tried, setTried] = React.useState(false);

  const switchMode = (next) => {
    if (next === mode) return;
    if (next === 'json') { setJson(segmentToJson(d.segment)); setJsonError(null); }
    if (next === 'builder' && jsonError) return; // stay until the JSON is fixed
    setMode(next);
  };

  const onJson = (text) => {
    setJson(text);
    const r = parseSegmentJson(text);
    if (r.error) setJsonError(r.error);
    else { setJsonError(null); set({ segment: r.segment }); }
  };

  const errors = {
    name: !d.name.trim() ? 'Give the use case a name.' : null,
    markets: d.scope === 'public' && d.markets.length === 0 ? 'Pick at least one market.' : null,
    criteria: jsonError ? 'Fix the JSON before saving.' : !hasFilters(d.segment) ? 'Add at least one filter.' : null,
  };
  const valid = !Object.values(errors).some(Boolean);

  const back = (toast) => navigate('/admin/use-cases', { state: toast ? { toast, scope: d.scope } : { scope: d.scope } });
  const save = () => {
    setTried(true);
    if (!valid) return;
    saveUseCase({ ...d, markets: d.scope === 'public' ? d.markets : [] });
    back(d.id ? 'Use case updated' : 'Use case created');
  };

  const allMarkets = d.markets.length === MARKETS.length;

  return (
    <div style={{ minHeight: '100%', fontFamily: DS.ff, display: 'flex', flexDirection: 'column', gap: 20, paddingBottom: 48 }}>
      <PageHeader
        title={editId ? 'Edit use case' : 'New use case'}
        description="A pre-saved segment shown as an example in the tenant segmentation engine."
        actions={(
          <div style={{ display: 'flex', gap: 8 }}>
            <Btn type="Tertiary" onClick={() => back()}>Cancel</Btn>
            <Btn type="Primary" onClick={save}>{editId ? 'Save changes' : 'Create use case'}</Btn>
          </div>
        )}
      />

      {/* Details */}
      <Section title="Details" sub="Name and description are customer-facing — they appear in the tenant's builder.">
        <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr) minmax(0, 1fr)', gap: 16, alignItems: 'start' }}>
          <Field label="Name" required value={d.name} onChange={(e) => set({ name: e.target.value })}
                 placeholder="e.g. Abonnés newsletter" error={tried ? errors.name : null} />
          <Field label="Description" value={d.description} onChange={(e) => set({ description: e.target.value })}
                 placeholder="e.g. Contacts who accepted the newsletter opt-in"
                 help="Shown under the name in the segmentation engine." />
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr) minmax(0, 1fr)', gap: 16, alignItems: 'start' }}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            <Label required>Visibility</Label>
            {Object.entries(SCOPES).map(([id, s]) => (
              <Radio key={id} name="scope" value={id} checked={d.scope === id} onChange={() => set({ scope: id })}
                label={(
                  <span style={{ display: 'flex', flexDirection: 'column' }}>
                    <span style={{ ...TY.bodyMd, color: DS.textStrong }}>{s.label}</span>
                    <span style={{ ...TY.bodySm, color: DS.textSecondary }}>{s.sub}</span>
                  </span>
                )} />
            ))}
          </div>

          {d.scope === 'public' ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
              <Label required right={(
                <Btn type="Tertiary" size="Sm" onClick={() => set({ markets: allMarkets ? [] : [...MARKETS] })}>
                  {allMarkets ? 'Clear all' : 'Select all'}
                </Btn>
              )}>
                Markets
              </Label>
              <MultiSelect width="100%" maxChips={4} value={d.markets} onChange={(markets) => set({ markets })}
                           placeholder="Choose the markets that see this use case"
                           options={MARKETS.map((m) => ({ value: m, label: m }))} />
              {tried && errors.markets && <ErrorText>{errors.markets}</ErrorText>}
            </div>
          ) : (
            <Note tone="info">Only <strong>{CURRENT_TENANT}</strong> sees this use case, whatever its market.</Note>
          )}
        </div>
      </Section>

      {/* Criteria */}
      <Section
        title="Segment criteria"
        sub="Build it with the segmentation engine, or paste the segment JSON. Both edit the same criteria."
        right={(
          <Tabs value={mode} onChange={switchMode} width={170}
                tabs={[{ value: 'builder', label: 'Segmentation engine' }, { value: 'json', label: 'JSON' }]} />
        )}
      >
        {mode === 'builder' ? (
          <SegmentBuilder value={d.segment} onChange={(segment) => set({ segment })} />
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            <Label right={(
              <Btn type="Tertiary" size="Sm" disabled={!!jsonError} onClick={() => setJson(segmentToJson(d.segment))}>
                Format
              </Btn>
            )}>
              Segment JSON
            </Label>
            <textarea
              value={json}
              onChange={(e) => onJson(e.target.value)}
              spellCheck={false}
              rows={16}
              style={{
                ...TY.monoMd, fontFamily: DS.ffm, color: DS.textStrong, lineHeight: '18px',
                padding: 12, boxSizing: 'border-box', width: '100%', resize: 'vertical',
                background: DS.surfaceCanvas, borderRadius: DS.radiusLg, outline: 'none',
                border: `1px solid ${jsonError ? DS.feedbackDanger : DS.borderField}`,
              }}
            />
            {jsonError
              ? <Note tone="error">{jsonError}</Note>
              : <Note tone="info">Valid segment — the engine tab shows it as filters. Fields are checked against the filter catalogue.</Note>}
          </div>
        )}
        {tried && errors.criteria && !jsonError && <ErrorText>{errors.criteria}</ErrorText>}
      </Section>
    </div>
  );
}
