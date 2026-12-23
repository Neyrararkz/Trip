export const formatDate = (iso) => iso.split('-').reverse().join('.');

export const formatMoney = (n, code) =>
  `${n.toLocaleString('ru-RU', { maximumFractionDigits: 2 })} ${code === 'KZT' ? '₸' : code}`;
