/**
 * Kitto (kitto.uz) Book Constants
 * ZERO STOCK PHOTOS — All books require authentic user-uploaded photos.
 */

export const BOOK_CATEGORIES = [
  'Badiiy adabiyot', 'Jahon adabiyoti', 'Biznes va moliya',
  'Shaxsiy rivojlanish', 'Psixologiya', 'IT va dasturlash',
  'Tarix va falsafa', 'Bolalar adabiyoti', 'Ilmiy-ommabop',
  'Detektiv va triller', 'Chet tillari', 'Boshqa',
] as const;

export const normalizeBookCategory = (category?: string) => {
  const name = (category || '').trim();
  return ({'Biznes & Moliya':'Biznes va moliya','IT & Dasturlash':'IT va dasturlash','Tarix & Falsafa':'Tarix va falsafa'} as Record<string,string>)[name] || name;
};

export const BOOK_CONDITIONS = [
  { id: 'yangi', label: 'Yangi' },
  { id: 'yaxshi', label: "A'lo holatda" },
  { id: 'oʻqilgan', label: "O'qilgan (yaxshi)" },
] as const;

export const formatBookCondition = (condition?: string): string => {
  if (!condition) return "A'lo holatda";
  const lower = condition.toLowerCase().trim();
  if (lower === 'yangi' || lower === 'new') return 'Yangi';
  if (lower === 'yaxshi' || lower.includes("a'lo") || lower.includes('alo') || lower === 'like new') return "A'lo holatda";
  if (lower.includes('oʻqilgan') || lower.includes("o'qilgan") || lower.includes('oqilgan') || lower === 'good' || lower === 'used') return "O'qilgan (yaxshi)";
  return condition;
};

export const formatSwapTermType = (termType?: string): string => {
  if (termType === 'gift') return 'Hadya qilinadi';
  if (termType === 'temporary') return "Vaqtincha o'qishga";
  return 'Doimiy almashish';
};

