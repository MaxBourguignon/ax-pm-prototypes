/**
 * Destinations — catalogue (/destinations).
 * The mirror of Connect: where the club pushes audiences, events and messages
 * OUT of Arenametrix to its tools. Connected destinations first, then the
 * catalogue of tools not configured yet.
 * Spec: SPEC_Destinations_prototype.md §3.2.
 */
import React from 'react';
import { useNavigate } from 'react-router-dom';
import { DS, TY } from '../../utils/designSystem';
import Ico from '../../utils/icons';
import { Btn } from '../../components/Btn';
import { Badge } from '../../components/Tag';
import { Field } from '../../components/Field';
import Modal from '../../components/Modal';
import Toast from '../../components/Toast';
import PageHeader from '../../components/PageHeader';
import KpiCard from '../../components/Kpi';
import StatePreview from '../../components/StatePreview';
import Skel from '../../components/Skeleton';
import { EmptyState, ErrorState } from '../../components/Feedback';
import { Section, Note, DestLogo, DestStatus, KpiRow } from './DestinationsUI';
import { useDestinations, connectDestination } from './destinationsStore';
import { CLUB, fmt, ago, within30d } from './destinationsMock';

/* Card of a configured destination — whole card opens the detail page. */
function ConnectedCard({ dest, syncs, runs, onOpen }) {
  const [hover, setHover] = React.useState(false);
  const mine = syncs.filter((s) => s.destinationId === dest.id);
  const last = runs.find((r) => r.destinationId === dest.id);
  const contacts = Math.max(0, ...mine.filter((s) => s.type !== 'event').map((s) => s.base ?? 0));
  const two = dest.direction === 'two_way';
  return (
    <div role="button" tabIndex={0} onClick={onOpen}
      onKeyDown={(e) => { if (e.key === 'Enter') onOpen(); }}
      onMouseEnter={() => setHover(true)} onMouseLeave={() => setHover(false)}
      style={{ display: 'flex', flexDirection: 'column', gap: 12, padding: 16, borderRadius: DS.radiusLg, cursor: 'pointer',
               border: `1px solid ${hover ? DS.borderStrong : DS.borderSection}`, background: DS.surfaceCanvas,
               transition: 'border-color .15s', boxSizing: 'border-box', minWidth: 0 }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
        <DestLogo dest={dest} />
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ ...TY.bodyMdBold, fontFamily: DS.ff, color: DS.textStrong }}>{dest.name}</div>
          <div style={{ ...TY.labelMd, fontFamily: DS.ff, color: DS.textSecondary, fontWeight: 400 }}>{dest.providerAccount}</div>
        </div>
        <DestStatus status={dest.status} />
      </div>
      <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
        <Badge tone="neutral">{dest.category}</Badge>
        {two && <Badge tone="accent">In &amp; out</Badge>}
      </div>
      <div style={{ ...TY.bodySm, fontFamily: DS.ff, color: DS.textSecondary }}>
        {mine.length} sync{mine.length !== 1 ? 's' : ''} · last send {last ? ago(last.startedAt) : '—'} · {fmt(contacts)} contacts
      </div>
      {two && (
        <div style={{ ...TY.labelMd, fontFamily: DS.ff, color: DS.textSecondary, fontWeight: 400, display: 'flex', gap: 6, alignItems: 'center' }}>
          <Ico.Refresh s={14} c={DS.textSecondary} /> Also brings “Pass installed / uninstalled” back onto each ticket
        </div>
      )}
      {dest.status === 'needs_attention' && dest.attention && (
        <div style={{ ...TY.labelMd, fontFamily: DS.ff, fontWeight: 400, color: DS.feedbackErrorText, display: 'flex', gap: 6, alignItems: 'flex-start' }}>
          <Ico.Warn s={14} c={DS.feedbackWarning} /> {dest.attention}
        </div>
      )}
    </div>
  );
}

function AvailableCard({ dest, onConnect }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 12, padding: 14, borderRadius: DS.radiusLg,
                  border: `1px solid ${DS.borderSection}`, background: DS.surfaceCanvas, opacity: dest.comingSoon ? 0.6 : 1, minWidth: 0 }}>
      <DestLogo dest={dest} />
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <span style={{ ...TY.bodyMdBold, fontFamily: DS.ff, color: DS.textStrong }}>{dest.name}</span>
          <Badge tone="neutral">{dest.category}</Badge>
        </div>
        <div style={{ ...TY.labelMd, fontFamily: DS.ff, color: DS.textSecondary, fontWeight: 400, marginTop: 2 }}>{dest.blurb}</div>
      </div>
      {dest.comingSoon ? <Badge tone="neutral">Coming soon</Badge> : <Btn type="Secondary" size="Sm" onClick={onConnect}>Connect</Btn>}
    </div>
  );
}

/* Fake connection modal for an available destination. */
function ConnectModal({ dest, onClose, onDone }) {
  const [account, setAccount] = React.useState('');
  const [token, setToken] = React.useState('');
  const [step, setStep] = React.useState('form'); // form → testing → ok
  React.useEffect(() => {
    if (step !== 'testing') return undefined;
    const t = setTimeout(() => setStep('ok'), 900);
    return () => clearTimeout(t);
  }, [step]);
  if (!dest) return null;
  const isHook = dest.id === 'webhook';
  return (
    <Modal open variant="center" size="md" onClose={onClose} title={`Connect ${dest.name}`}
      subtitle="Authorise Arenametrix to send data to this tool."
      footer={(
        <>
          <span style={{ flex: 1 }} />
          <Btn type="Secondary" onClick={onClose}>Cancel</Btn>
          {step === 'ok'
            ? <Btn type="Primary" onClick={() => onDone(account || (isHook ? 'Custom endpoint' : `${dest.name} – ${CLUB}`))}>Save destination</Btn>
            : <Btn type="Primary" disabled={!token || step === 'testing'} onClick={() => setStep('testing')}>{step === 'testing' ? 'Testing…' : 'Test connection'}</Btn>}
        </>
      )}>
      <div style={{ padding: 20, display: 'flex', flexDirection: 'column', gap: 16 }}>
        <Field label="Account name" value={account} onChange={(e) => setAccount(e.target.value)} placeholder={isHook ? 'e.g. Ticketing partner' : `e.g. ${CLUB} ads account`} style={{ width: '100%' }} />
        <Field label={isHook ? 'Destination URL' : 'Access token'} required value={token} onChange={(e) => setToken(e.target.value)}
          placeholder={isHook ? 'https://…' : 'Paste the token from your account settings'} style={{ width: '100%' }} />
        {step === 'ok'
          ? <Note>Connection successful. You can now create syncs to {dest.name}.</Note>
          : <Note>Technical details stay in Settings. Your marketing team only sees syncs, sends and contacts.</Note>}
      </div>
    </Modal>
  );
}

export default function DestinationsCatalogue() {
  const navigate = useNavigate();
  const store = useDestinations();
  const [pageState, setPageState] = React.useState('ready');
  const [connecting, setConnecting] = React.useState(null);
  const [toast, setToast] = React.useState(null);
  const notify = (m) => { setToast(m); setTimeout(() => setToast(null), 2600); };

  const connected = store.destinations.filter((d) => d.status !== 'available');
  const available = store.destinations.filter((d) => d.status === 'available');
  const recent = store.runs.filter((r) => within30d(r.startedAt));
  const kpis = [
    { label: 'Active destinations', value: connected.filter((d) => d.status !== 'paused').length, sub: `${available.filter((d) => !d.comingSoon).length} more ready to connect` },
    { label: 'Syncs running', value: store.syncs.filter((s) => s.status === 'active').length, sub: 'Audiences, events and messages' },
    { label: 'Contacts sent (last 30 days)', value: fmt(recent.reduce((n, r) => n + r.sent, 0)), sub: 'All destinations' },
    { label: 'Errors to review', value: recent.filter((r) => r.status !== 'success').length, sub: 'Failed or partial sends', subColor: DS.feedbackError },
  ];

  const body = () => {
    if (pageState === 'loading') {
      return <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>{[0, 1, 2].map((i) => <Skel key={i} h={88} />)}</div>;
    }
    if (pageState === 'error') return <ErrorState title="Couldn't load your destinations." onRetry={() => setPageState('ready')} />;
    if (pageState === 'empty') {
      return (
        <EmptyState icon={<Ico.Share s={24} c={DS.textSecondary} />} title="No destination yet"
          sub="Connect your emailing, wallet or SMS tool to start sending your segments."
          cta={<Btn onClick={() => setPageState('ready')}>Add a destination</Btn>} />
      );
    }
    return (
      <>
        <KpiRow>{kpis.map((k) => <KpiCard key={k.label} label={k.label} value={k.value} sub={k.sub} subColor={k.subColor} />)}</KpiRow>
        <Section title="Connected" sub="Tools Arenametrix already sends to. Open one to see its syncs and its sends.">
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: 12 }}>
            {connected.map((d) => <ConnectedCard key={d.id} dest={d} syncs={store.syncs} runs={store.runs} onOpen={() => navigate(`/destinations/${d.id}`)} />)}
          </div>
        </Section>
        <div id="dest-available" style={{ scrollMarginTop: 16 }}>
        <Section title="Available" sub="Tools you can connect in a few minutes.">
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(340px, 1fr))', gap: 12 }}>
            {available.map((d) => <AvailableCard key={d.id} dest={d} onConnect={() => setConnecting(d)} />)}
          </div>
        </Section>
        </div>
      </>
    );
  };

  return (
    <div style={{ minHeight: '100%', display: 'flex', flexDirection: 'column', gap: 20, paddingBottom: 48, fontFamily: DS.ff }}>
      <PageHeader title="Destinations" description="Send your audiences, events and messages to your tools."
        actions={<Btn iconLeft={<Ico.Plus s={16} c={DS.textOnBrand} />} onClick={() => document.getElementById('dest-available')?.scrollIntoView({ behavior: 'smooth' })}>Add a destination</Btn>} />
      {body()}
      {connecting && (
        <ConnectModal dest={connecting} onClose={() => setConnecting(null)}
          onDone={(account) => { connectDestination(connecting.id, account); notify(`${connecting.name} connected`); setConnecting(null); }} />
      )}
      <Toast toast={toast} />
      <StatePreview groups={[{ label: 'State', value: pageState, onChange: setPageState, options: ['ready', 'loading', 'empty', 'error'] }]} />
    </div>
  );
}
