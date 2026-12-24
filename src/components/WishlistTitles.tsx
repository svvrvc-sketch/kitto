'use client';

import { useState, type FormEvent } from 'react';
import { Plus, X } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';

const normalizeTitle = (text: string) =>
  text
    .trim()
    .replace(/\s+/g, ' ')
    .replace(/[‘’ʻʼ]/g, "'")
    .toLowerCase();

export function WishlistTitles() {
  const { user, updateProfile, openAuthModal } = useAuth();
  const titles = user?.wishlistBooks ?? [];
  const [value, setValue] = useState('');
  const [notice, setNotice] = useState('');
  const full = titles.length >= 6;

  function add(event: FormEvent) {
    event.preventDefault();
    const title = value.trim().replace(/\s+/g, ' ');
    if (!title || !user || full) return;
    if (titles.some((item) => normalizeTitle(item) === normalizeTitle(title))) {
      setNotice('Bu kitob ro‘yxatda bor.');
      return;
    }
    updateProfile({ wishlistBooks: [...titles, title] });
    setValue('');
    setNotice('Kitob qo‘shildi.');
  }

  return (
    <section className="rounded-3xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-stone-900 p-5 sm:p-7">
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-xl sm:text-2xl">O‘qimoqchi bo‘lganlarim</h2>
        {user && <span className="text-sm shrink-0">{titles.length} / 6</span>}
      </div>
      {user ? (
        <>
          <p className="mt-2 text-sm text-stone-600 dark:text-stone-300">
            {full
              ? 'Yangi kitob qo‘shish uchun bittasini olib tashlang.'
              : 'Boshqa kitobxonlar bu ro‘yxatni profilingizda ko‘rishi mumkin.'}
          </p>
          <form onSubmit={add} className="flex gap-2 mt-4">
            <input
              aria-label="Kitob nomi"
              value={value}
              onChange={(e) => {
                setValue(e.target.value);
                setNotice('');
              }}
              disabled={full}
              maxLength={140}
              placeholder="Kitob nomi"
              type="text"
              className="flex-1 min-w-0 px-3 py-3 border bg-stone-50 dark:bg-stone-800"
            />
            <button
              disabled={!value.trim() || full}
              className="flex items-center gap-1 bg-teal-700 text-white px-3 rounded-2xl text-sm disabled:opacity-50"
            >
              <Plus size={16} /> Qo‘shish
            </button>
          </form>
          <p role="status" className="text-sm mt-2">
            {notice}
          </p>
          <ul className="flex flex-wrap gap-2">
            {titles.map((item, index) => (
              <li
                key={index}
                className="flex max-w-full items-center gap-2 rounded-xl bg-teal-50 dark:bg-stone-800 pl-4"
              >
                <span className="break-words min-w-0">{item}</span>
                <button
                  aria-label={item + ' kitobini olib tashlash'}
                  className="p-3 shrink-0"
                  onClick={() => {
                    updateProfile({ wishlistBooks: titles.filter((_, i) => i !== index) });
                    setNotice('Kitob olib tashlandi.');
                  }}
                >
                  <X size={17} />
                </button>
              </li>
            ))}
          </ul>
        </>
      ) : (
        <button
          onClick={() => openAuthModal('Istaklar ro‘yxati uchun tizimga kiring')}
          className="bg-teal-700 text-white rounded-2xl mt-4 px-5 py-3"
        >
          Tizimga kirish
        </button>
      )}
    </section>
  );
}
