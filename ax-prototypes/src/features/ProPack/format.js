export const fmtValue = (v, f) =>
  f === 'eur' ? `€ ${Math.round(v).toLocaleString('en-US')}` : Math.round(v).toLocaleString('en-US');
