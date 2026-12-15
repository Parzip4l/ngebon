/** Format Rupiah dari ratusan hingga Triliyuner! */
export function formatRupiah(amount: number): string {
  const abs = Math.abs(amount);
  const sign = amount < 0 ? '-' : '';
  if (abs >= 1_000_000_000_000) {
    return `${sign}Rp ${(abs / 1_000_000_000_000).toFixed(2).replace('.', ',')} T`;
  }
  if (abs >= 1_000_000_000) {
    return `${sign}Rp ${(abs / 1_000_000_000).toFixed(2).replace('.', ',')} M`;
  }
  if (abs >= 1_000_000) {
    return `${sign}Rp ${(abs / 1_000_000).toFixed(2).replace('.', ',')} Jt`;
  }
  return `${sign}Rp ${Math.round(abs).toLocaleString('id-ID')}`;
}

export function formatHectares(ha: number): string {
  if (ha >= 1_000_000) {
    return `${(ha / 1_000_000).toFixed(2).replace('.', ',')} Jt Ha`;
  }
  if (ha >= 1_000) {
    return `${(ha / 1_000).toFixed(1).replace('.', ',')} Rb Ha`;
  }
  return `${ha.toLocaleString('id-ID')} Ha`;
}
