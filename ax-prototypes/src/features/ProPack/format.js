export const fmtValue = (v, f) => {
  if (f === 'eur') return `€ ${Math.round(v).toLocaleString('en-US')}`;
  if (f === 'dec') return v.toLocaleString('en-US', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
  if (f === 'pct') return `${v.toLocaleString('en-US', { maximumFractionDigits: 1 })}%`;
  return Math.round(v).toLocaleString('en-US');
};
