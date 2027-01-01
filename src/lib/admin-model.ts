export const sections = {
  members: 'Hisoblar',
  listings: 'E’lonlar',
  tickets: 'So‘rovlar',
  searches: 'Izlanmoqda',
  history: 'Amallar tarixi',
};
export type Section = keyof typeof sections;
export type Entry = {
  id: string;
  title: string;
  detail: string;
  status: string;
  created_at: string;
  last_sign_in_at?: string;
  locked?: boolean;
};
export type Snapshot = Record<Section, Entry[]> &
  Record<
    | 'users'
    | 'joined'
    | 'signed'
    | 'confirmed'
    | 'books'
    | 'active'
    | 'swapped'
    | 'reading'
    | 'requests'
    | 'pending'
    | 'wanted'
    | 'profiles'
    | 'votes',
    number
  > & { trend: { day: string; n: number }[] };
const labels: Record<string, string> = {
  active: 'Faol',
  swapped: 'Yakunlangan',
  temporarily_given: 'Mutolaada',
  in_exchange: 'Band',
  confirmed: 'Tasdiqlangan',
  unconfirmed: 'Tasdiqlanmagan',
  pending: 'Kutilmoqda',
  reserved: 'Band',
  reading: 'Mutolaada',
  returned: 'Qaytarilgan',
  completed: 'Yakunlangan',
  declined: 'Rad etilgan',
  cancelled: 'Bekor qilingan',
  sale: 'Sotuv',
  rent: 'Ijara',
  temporary: 'Bepul mutolaa',
  gift: 'Sovg‘a',
  permanent: 'Almashuv',
  close: 'Yakunlandi',
  restore: 'Tiklandi',
  delete: 'O‘chirildi',
};
export const label = (s: string) => (Object.hasOwn(labels, s) ? labels[s] : s);
