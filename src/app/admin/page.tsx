'use client';
import { useCallback, useEffect, useState } from 'react';
import {
  ArrowLeft,
  RefreshCw,
  ShieldCheck,
  Search,
  Trash2,
  Users,
  BookOpen,
  Inbox,
  BookMarked,
} from 'lucide-react';
import Link from 'next/link';
import { useAuth } from '@/context/AuthContext';
import { supabase } from '@/lib/supabase';
import {
  sections,
  label,
  type Snapshot,
  type Entry,
  type Section,
} from '@/lib/admin-model';
import styles from './panel.module.css';

const date = (s: string) =>
  new Date(s).toLocaleDateString('ru-RU', { timeZone: 'Asia/Tashkent' });
const tabs = { overview: 'Umumiy', ...sections };
type Tab = keyof typeof tabs;
async function request(id: string, body?: object) {
  const {
    data: { session },
  } = await supabase.auth.getSession();
  if (session?.user.id !== id) throw Error('Qayta kiring.');
  const response = await fetch('/api/admin', {
    method: body ? 'POST' : 'GET',
    cache: 'no-store',
    headers: {
      Authorization: 'Bearer ' + session.access_token,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(body),
  });
  if (!response.ok)
    throw Error(
      response.status === 403
        ? 'Bu sahifa faqat administrator uchun.'
        : response.status === 409
          ? 'E’lon o‘zgargan yoki faol so‘rov bor. Ro‘yxatni yangilang.'
          : 'Ma’lumotni olish imkoni bo‘lmadi.',
    );
  return response.json();
}

export default function Admin() {
  const { user, isAuthenticated, openAuthModal } = useAuth();
  const id = isAuthenticated ? user?.id : undefined;
  return (
    <main className={styles.panel}>
      <header>
        <Link href="/" aria-label="Bosh sahifa">
          <ArrowLeft size={20} />
        </Link>
        <h1>Admin paneli</h1>
        <ShieldCheck size={21} />
      </header>
      {id ? (
        <Dashboard key={id} id={id} />
      ) : (
        <section>
          <p>Admin hisobingiz bilan kiring.</p>
          <button onClick={() => openAuthModal()}>Kirish</button>
        </section>
      )}
    </main>
  );
}

function Dashboard({ id }: { id: string }) {
  const [data, setData] = useState<Snapshot>();
  const [tab, setTab] = useState<Tab>('overview');
  const [busy, setBusy] = useState(true);
  const [notice, setNotice] = useState('');
  const [q, search] = useState('');
  const [status, filter] = useState('');
  const [limit, setLimit] = useState(20);
  const load = useCallback(async () => {
    setBusy(true);
    setNotice('');
    try {
      setData(await request(id));
    } catch (e) {
      setData(undefined);
      setNotice((e as Error).message);
    } finally {
      setBusy(false);
    }
  }, [id]);
  useEffect(() => {
    const t = new URLSearchParams(location.search).get('tab');
    if (t && Object.hasOwn(tabs, t)) setTab(t as Tab);
    void load();
  }, [load]);
  function select(t: Tab) {
    setTab(t);
    search('');
    filter('');
    setLimit(20);
    window.history.replaceState(null, '', '/admin?tab=' + t);
  }
  async function moderate(r: Entry, action: string) {
    const verb =
      action === 'delete'
        ? 'butunlay o‘chirilsin'
        : action === 'close'
          ? 'yakunlansin'
          : 'tiklansin';
    if (!window.confirm('«' + r.title + '» e’loni ' + verb + 'mi?')) return;
    setBusy(true);
    try {
      await request(id, { id: r.id, status: r.status, action });
      await load();
    } catch (e) {
      setNotice((e as Error).message);
      setBusy(false);
    }
  }
  const list = data && tab !== 'overview' ? data[tab] : [];
  const rows = list.filter(
    (r) =>
      (!status || r.status === status) &&
      [r.title, r.detail, r.id]
        .join(' ')
        .toLowerCase()
        .includes(q.trim().toLowerCase()),
  );
  const peak = Math.max(1, ...(data?.trend.map((t) => t.n) || []));
  return (
    <>
      <div className={styles.tools}>
        <nav>
          {(Object.keys(tabs) as Tab[]).map((t) => (
            <button key={t} aria-pressed={tab === t} onClick={() => select(t)}>
              {tabs[t]}
            </button>
          ))}
        </nav>
        <button
          title="Yangilash"
          aria-label="Yangilash"
          disabled={busy}
          onClick={load}
        >
          <RefreshCw size={17} className={busy ? 'animate-spin' : ''} />
        </button>
      </div>
      {notice && <p role="alert">{notice}</p>}
      {busy && !data && <p role="status">Yuklanmoqda…</p>}
      {data &&
        (tab === 'overview' ? (
          <>
            <div className={styles.cards}>
              {(
                [
                  [
                    'members',
                    Users,
                    data.users,
                    data.joined + ' ta yangi · 7 kun',
                  ],
                  ['listings', BookOpen, data.books, data.active + ' ta faol'],
                  [
                    'tickets',
                    Inbox,
                    data.requests,
                    data.pending + ' ta javob kutmoqda',
                  ],
                  ['searches', BookMarked, data.wanted, 'Kitob qidiruvlari'],
                ] as const
              ).map(([t, Icon, count, hint]) => (
                <button key={t} onClick={() => select(t)}>
                  <Icon size={19} />
                  {sections[t]}
                  <strong>{count}</strong>
                  <small>{hint}</small>
                </button>
              ))}
            </div>
            <div className={styles.summary}>
              <section>
                <h2>Yangi hisoblar</h2>
                <small>Oxirgi 14 kun · Toshkent vaqti</small>
                <div className={styles.chart}>
                  {data.trend.map(({ day, n }) => (
                    <div key={day} title={day + ' · ' + n}>
                      <span>{n}</span>
                      <i
                        style={{
                          height: Math.max(2, (n / peak) * 106),
                          opacity: n ? 1 : 0.22,
                        }}
                      />
                      <small>{day.slice(-2)}</small>
                    </div>
                  ))}
                </div>
              </section>
              <section>
                <h2>Faollik</h2>
                {Object.entries({
                  'Tasdiqlangan hisoblar': data.confirmed,
                  Profillar: data.profiles,
                  '7 kunda kirganlar': data.signed,
                  'Yakunlangan e’lonlar': data.swapped,
                  'Mutolaadagi kitoblar': data.reading,
                  'Hududiy ovozlar': data.votes,
                }).map(([name, n]) => (
                  <div className={styles.metric} key={name}>
                    {name}
                    <b>{n}</b>
                  </div>
                ))}
              </section>
            </div>
          </>
        ) : (
          <section>
            <div className={styles.filters}>
              <label>
                <Search size={17} />
                <input
                  type="search"
                  placeholder="Qidirish"
                  aria-label="Qidirish"
                  value={q}
                  onChange={(e) => search(e.target.value)}
                />
              </label>
              <select
                aria-label="Holat"
                value={status}
                onChange={(e) => filter(e.target.value)}
              >
                <option value="">Barcha holatlar</option>
                {Array.from(new Set(list.map((r) => r.status))).map((s) => (
                  <option key={s} value={s}>
                    {label(s)}
                  </option>
                ))}
              </select>
            </div>
            <small>
              {rows.length} ta natija{' '}
              {list.length === 500 ? '· Oxirgi 500 ta yozuv ichidan' : ''}
            </small>
            {rows.slice(0, limit).map((r) => (
              <article key={r.id}>
                <div>
                  {tab === 'listings' ? (
                    <Link href={'/book/' + encodeURIComponent(r.id)}>
                      {r.title}
                    </Link>
                  ) : (
                    <b>{r.title}</b>
                  )}
                  <small>{r.detail}</small>
                  <small>
                    {date(r.created_at)}
                    {r.last_sign_in_at
                      ? ' · Oxirgi kirish ' + date(r.last_sign_in_at)
                      : ''}
                  </small>
                </div>
                <span>{label(r.status)}</span>
                {tab === 'listings' &&
                  (r.locked ? (
                    <small>Faol so‘rov bor</small>
                  ) : (
                    ['active', 'swapped'].includes(r.status) && (
                      <aside>
                        <button
                          disabled={busy}
                          onClick={() =>
                            moderate(
                              r,
                              r.status === 'active' ? 'close' : 'restore',
                            )
                          }
                        >
                          {r.status === 'active' ? 'Yakunlash' : 'Tiklash'}
                        </button>
                        <button
                          disabled={busy}
                          aria-label={r.title + ' e’lonini o‘chirish'}
                          onClick={() => moderate(r, 'delete')}
                        >
                          <Trash2 size={16} />
                        </button>
                      </aside>
                    )
                  ))}
              </article>
            ))}
            {!rows.length && <p>Ma’lumot topilmadi.</p>}
            {rows.length > limit && (
              <button onClick={() => setLimit((n) => n + 20)}>
                Yana ko‘rsatish
              </button>
            )}
          </section>
        ))}
    </>
  );
}
