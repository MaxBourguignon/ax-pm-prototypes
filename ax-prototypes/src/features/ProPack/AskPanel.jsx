/**
 * AskPanel: the side panel where a user asks for a tile in plain words.
 *
 * A scripted stand-in for the AI. The AI never calculates: it picks a tool
 * (count, break down, over time) and fills in its parameters; the number
 * comes from the engine with a fixed definition. It also returns the data
 * shape and suggests the best-fitting visual; the user can pick another that
 * fits. Three outcomes:
 *   tile     preview + "How this is calculated", then Keep / Change
 *   askBack  an ambiguous word is asked back before counting
 *   refuse   data not held: say what is missing, show no number
 */
import React from 'react';
import { DS, TY } from '../../utils/designSystem';
import Ico from '../../utils/icons';
import Modal from '../../components/Modal';
import { Btn } from '../../components/Btn';
import { TextArea } from '../../components/Field';
import Card from '../../components/Card';
import Skeleton from '../../components/Skeleton';
import { TileBody, VizPicker } from './Tile';
import { VIZ, vizOptions, whyBest } from './vizCatalog';
import { EXAMPLE_QUESTIONS, scriptFor } from './mockData';

export function HowCalculated({ calc, extra = [] }) {
  const row = (k, v) => (
    <div style={{ display: 'grid', gridTemplateColumns: '96px 1fr', gap: 8 }}>
      <span style={{ ...TY.labelMd, fontFamily: DS.ff, color: DS.textSecondary }}>{k}</span>
      <span style={{ ...TY.bodySm, fontFamily: DS.ff, color: DS.textDefault }}>{v}</span>
    </div>
  );
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 6, padding: 12, borderRadius: 8, background: DS.surfaceSubtle }}>
      <span style={{ ...TY.labelLg, fontFamily: DS.ff, color: DS.textStrong }}>How this is calculated</span>
      {row('Tool', calc.tool)}
      {row('Counts', calc.measure)}
      {row('Conditions', [...calc.conditions, ...extra].join(' · '))}
      {row('Definition', calc.definition)}
      {row('Source', 'Arenametrix segmentation engine')}
    </div>
  );
}

export default function AskPanel({ open, onClose, onKeep, compare }) {
  const [question, setQuestion] = React.useState('');
  const [phase, setPhase] = React.useState('idle'); // idle | thinking | result
  const [result, setResult] = React.useState(null);

  const reset = () => { setQuestion(''); setPhase('idle'); setResult(null); };
  const close = () => { reset(); onClose(); };

  const ask = (q = question) => {
    if (!q.trim()) return;
    setQuestion(q);
    setPhase('thinking');
    setTimeout(() => { setResult(scriptFor(q)); setPhase('result'); }, 900);
  };

  const footer = result?.kind === 'tile' ? (
    <>
      <span style={{ flex: 1 }} />
      <Btn type="Secondary" onClick={() => { setPhase('idle'); setResult(null); }}>Change</Btn>
      <Btn type="Primary" onClick={() => { onKeep(result.tile); reset(); }}>Keep on dashboard</Btn>
    </>
  ) : null;

  return (
    <Modal open={open} onClose={close} title="Ask for a tile" subtitle="Ask in your own words. The answer comes from your Arenametrix data." width={480} footer={footer}>
      <div style={{ padding: 20, display: 'flex', flexDirection: 'column', gap: 16 }}>
        <TextArea label="Your question" value={question} onChange={(e) => setQuestion(e.target.value)}
                  placeholder="e.g. Tickets per week for Summer Festival 2026, against last edition" />
        <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
          <Btn type="Primary" iconLeft={<Ico.AIicon s={16} c={DS.textInverse} />} disabled={!question.trim() || phase === 'thinking'} onClick={() => ask()}>Ask</Btn>
        </div>

        {phase === 'idle' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            <span style={{ ...TY.labelMd, fontFamily: DS.ff, color: DS.textSecondary }}>Try one of these</span>
            {EXAMPLE_QUESTIONS.map((q) => (
              <Btn key={q} type="Ghost" size="Sm" style={{ justifyContent: 'flex-start', textAlign: 'left' }} onClick={() => ask(q)}>{q}</Btn>
            ))}
          </div>
        )}

        {phase === 'thinking' && (
          <Card style={{ padding: 16, display: 'flex', flexDirection: 'column', gap: 10 }}>
            <span style={{ ...TY.bodySm, fontFamily: DS.ff, color: DS.textSecondary }}>Picking a tool and filling it in…</span>
            <Skeleton w="50%" h={12} /><Skeleton w="30%" h={24} /><Skeleton w="80%" h={10} />
          </Card>
        )}

        {phase === 'result' && result.kind === 'tile' && (
          <>
            <Card style={{ padding: 16, display: 'flex', flexDirection: 'column', gap: 12 }}>
              <span style={{ ...TY.labelLg, fontFamily: DS.ff, color: DS.textStrong }}>{result.tile.title}</span>
              <TileBody tile={result.tile} compare={compare === 'none' ? 'prev' : compare} />
            </Card>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              <span style={{ ...TY.labelMd, fontFamily: DS.ff, color: DS.textSecondary }}>
                Suggested visual: {VIZ[vizOptions(result.tile)[0]].label}. {whyBest(result.tile)}
              </span>
              <VizPicker tile={result.tile} onChange={(v) => setResult({ ...result, tile: { ...result.tile, viz: v } })} />
            </div>
            <HowCalculated calc={result.tile.calc} />
          </>
        )}

        {phase === 'result' && result.kind === 'askBack' && (
          <Card style={{ padding: 16, display: 'flex', flexDirection: 'column', gap: 12 }}>
            <span style={{ ...TY.bodyMd, fontFamily: DS.ff, color: DS.textDefault }}>{result.text}</span>
            {result.options.map((o) => (
              <Btn key={o.label} type="Secondary" onClick={() => setResult({ kind: 'tile', tile: o.tile })}>{o.label}</Btn>
            ))}
          </Card>
        )}

        {phase === 'result' && result.kind === 'refuse' && (
          <div style={{ display: 'flex', gap: 10, padding: 14, borderRadius: 8, background: DS.feedbackWarningBg }}>
            <Ico.Warn s={18} c={DS.feedbackWarning} />
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              <span style={{ ...TY.bodyMd, fontFamily: DS.ff, color: DS.textDefault }}>{result.text}</span>
              <Btn type="Secondary" size="Sm" onClick={() => ask('Tickets per week for Summer Festival 2026, against last edition')}>Show: {result.nearest}</Btn>
            </div>
          </div>
        )}
      </div>
    </Modal>
  );
}
