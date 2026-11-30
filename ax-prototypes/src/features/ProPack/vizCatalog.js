/**
 * Visual catalogue for Pro Pack tiles.
 *
 * A tile is a declarative spec: { shape, viz, data }. The AI (scripted here)
 * returns the data shape and picks the best-fitting visual; the user can switch
 * to any other visual that fits the same shape. The app draws every visual with
 * AX components, so a tile never carries code of its own (option C).
 *
 * Shapes
 *   single    one number           { value, previous, target?, fmt }
 *   series    a value over time    { series: [{ x, current, previous }] }
 *   category  a split by one field { rows: [{ label, value }], whole?, ordered? }
 *   matrix    a split by two fields{ rowLabels, colLabels, values: [[n]] }
 *   table     rows with columns    { columns: [..], rows: [[..]] }
 */

export const VIZ = {
  number:   { label: 'Number',         icon: 'Info'  },
  progress: { label: 'Progress to target', icon: 'TrendUp' },
  line:     { label: 'Line',           icon: 'TrendUp' },
  area:     { label: 'Area',           icon: 'TrendUp' },
  column:   { label: 'Columns',        icon: 'Chart' },
  hbar:     { label: 'Bars (ranked)',  icon: 'Chart' },
  donut:    { label: 'Donut',          icon: 'Donut' },
  funnel:   { label: 'Funnel',         icon: 'Filter' },
  heatmap:  { label: 'Heatmap',        icon: 'Calendar' },
  stacked:  { label: 'Stacked columns', icon: 'Chart' },
  table:    { label: 'Table',          icon: 'List' },
};

/** Visuals that fit a tile's data, best first. */
export function vizOptions(tile) {
  const d = tile.data;
  switch (tile.shape) {
    case 'single':   return d.target ? ['progress', 'number'] : ['number'];
    case 'series':   return d.series.length <= 8 ? ['column', 'line', 'area', 'table'] : ['line', 'area', 'column', 'table'];
    case 'category': {
      if (d.ordered) return ['funnel', 'hbar', 'column', 'table'];
      if (d.whole && d.rows.length <= 5) return ['donut', 'hbar', 'column', 'table'];
      return ['hbar', 'column', 'donut', 'table'];
    }
    case 'matrix':   return ['heatmap', 'stacked', 'table'];
    default:         return ['table'];
  }
}

/** One line on why the first option is the best fit. */
export function whyBest(tile) {
  const best = vizOptions(tile)[0];
  return {
    number: 'One number with its change against the comparison.',
    progress: 'A number with a target: shows how far along you are.',
    line: 'Many periods: a line shows the trend, the comparison as a dashed line.',
    column: 'Few periods: columns are easier to read than a line.',
    hbar: 'A ranked split: bars sorted from largest to smallest.',
    donut: 'Parts of one whole, few parts: a donut shows the shares.',
    funnel: 'Steps in a fixed order: a funnel shows where people drop out.',
    heatmap: 'Two fields at once: colour shows where the peaks are.',
    table: 'Exact values in rows and columns.',
  }[best] ?? '';
}

export const PALETTE_KEYS = ['brandPrimary', 'purple400', 'teal500', 'orange400', 'pink600', 'slate400'];
