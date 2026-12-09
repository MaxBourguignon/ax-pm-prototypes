/**
 * Tile: one tile on a Pro Pack dashboard.
 *
 * A tile is a spec { shape, viz, data } (see vizCatalog.js); Viz draws it. The visual
 * menu lists only the visuals that fit the tile's data shape, best first, so a
 * user can switch without breaking the meaning. Wide tiles: time series and
 * two-field splits need the room.
 */
import React from 'react';
import { DS, TY } from '../../utils/designSystem';
import Ico from '../../utils/icons';
import Card from '../../components/Card';
import IconBtn from '../../components/Iconbtn';
import Tooltip from '../../components/Tooltip';
import Skeleton from '../../components/Skeleton';
import { ActionMenu } from '../../components/ActionMenu';
import { Chip } from '../../components/Chip';
import Viz from './Viz';
import { VIZ, vizOptions } from './vizCatalog';

export const TileBody = Viz;

const vizIcon = (v, c) => { const I = Ico[VIZ[v].icon] ?? Ico.Chart; return <I s={16} c={c} />; };

/** Chips to pick a visual; the first one is the suggested fit. */
export function VizPicker({ tile, onChange }) {
  const opts = vizOptions(tile);
  if (opts.length < 2) return null;
  return (
    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
      {opts.map((v, i) => (
        <Chip key={v} label={i === 0 ? `${VIZ[v].label} (best fit)` : VIZ[v].label} selected={tile.viz === v}
              icon={vizIcon(v, tile.viz === v ? DS.textInverse : DS.textSecondary)} onClick={() => onChange(v)} />
      ))}
    </div>
  );
}

export function TileSkeleton() {
  return (
    <Card style={{ padding: 16, display: 'flex', flexDirection: 'column', gap: 12, minHeight: 150 }}>
      <Skeleton w="60%" h={12} />
      <Skeleton w="40%" h={28} />
      <Skeleton w="80%" h={10} />
    </Card>
  );
}

export default function Tile({ tile, compare, highlight, onDetail, onVizChange, onDownload }) {
  if (tile.shape === 'section') {
    return (
      <div style={{ gridColumn: '1 / -1', paddingTop: 8, borderBottom: `1px solid ${DS.borderDivider}`, paddingBottom: 6 }}>
        <span style={{ ...TY.titleMd, fontFamily: DS.ff, color: DS.textStrong }}>{tile.title}</span>
      </div>
    );
  }
  const wide = (tile.shape === 'series' || tile.shape === 'matrix' || tile.shape === 'table' || tile.viz === 'table') && tile.viz !== 'number';
  const opts = vizOptions(tile);
  return (
    <div style={{ gridColumn: wide ? 'span 2' : 'span 1', transition: 'box-shadow 0.4s',
                  boxShadow: highlight ? `0 0 0 2px ${DS.brandPrimary}` : 'none', borderRadius: 12 }}>
      <Card style={{ padding: 16, display: 'flex', flexDirection: 'column', gap: 12, height: '100%', boxSizing: 'border-box' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
          <span style={{ ...TY.labelLg, fontFamily: DS.ff, color: DS.textStrong, flex: 1 }}>{tile.title}</span>
          {opts.length > 1 && (
            <ActionMenu icon={vizIcon(tile.viz, DS.textSecondary)} size="Sm" width={220}
              items={opts.map((v, i) => ({
                label: i === 0 ? `${VIZ[v].label} (best fit)` : VIZ[v].label,
                icon: vizIcon(v, DS.textSecondary), selected: tile.viz === v, onClick: () => onVizChange(tile.id, v),
              }))} />
          )}
          <Tooltip label="How this is calculated">
            <IconBtn icon={<Ico.Info s={16} />} kind="Ghost" size="Sm" aria-label="How this is calculated" onClick={() => onDetail(tile)} />
          </Tooltip>
          <ActionMenu size="Sm" width={220} items={[
            { label: 'View as table', icon: <Ico.List s={16} c={DS.textSecondary} />, hidden: !opts.includes('table') || tile.viz === 'table', onClick: () => onVizChange(tile.id, 'table') },
            { label: 'Download data (CSV)', icon: <Ico.Download s={16} c={DS.textSecondary} />, onClick: () => onDownload?.(tile, 'CSV') },
            { label: 'Download data (Excel)', icon: <Ico.Export s={16} c={DS.textSecondary} />, onClick: () => onDownload?.(tile, 'Excel') },
          ]} />
        </div>
        <Viz tile={tile} compare={compare} />
      </Card>
    </div>
  );
}
