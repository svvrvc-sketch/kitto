'use client';

import { useState } from 'react';
import { Copy, MessageCircle, Phone, Send } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/context/ToastContext';
import type { Book } from '@/types/book';
import styles from './OwnerContact.module.css';

export function OwnerContact({book}: {book: Book}) {
  const {user, isAuthenticated} = useAuth();
  const {showToast} = useToast();
  const [fallback, setFallback] = useState(false);
  const raw = book.ownerContact?.replace(/[\s()-]/g, '') || '';
  if (!user || !isAuthenticated || user.id === book.ownerId || !/^\+?[1-9]\d{7,14}$/.test(raw)) return null;
  const phone = /^\d{9}$/.test(raw) ? '+998' + raw : '+' + raw.replace(/^\+/, '');
  const message = encodeURIComponent('Assalomu alaykum! «' + book.title + '» kitobi hali bormi?');
  const apple = typeof navigator !== 'undefined' && (/iPhone|iPad|iPod/.test(navigator.userAgent) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1));
  return (
    <div className={styles.contacts} role="group" aria-label="Kitob egasi bilan bog‘lanish">
      <a href={'tel:' + phone}><Phone size={17}/>Qo‘ng‘iroq</a>
      <a href={'sms:' + phone + (apple ? '&' : '?') + 'body=' + message}
        onClick={() => setFallback(true)}><MessageCircle size={18}/>SMS</a>
      <a href={'https://t.me/' + phone + '?text=' + message} target="_blank" rel="noopener noreferrer"
        aria-label="Telegram orqali egasiga yozish"><Send size={17}/>Telegram</a>
      {fallback && <button type="button" onClick={async () => {
        try {
          await navigator.clipboard.writeText(phone);
          showToast('Raqam nusxalandi', 'success');
          setFallback(false);
        } catch { showToast('Raqamni qo‘lda nusxalang', 'error'); }
      }}><Copy size={15}/><bdi>{phone}</bdi> Nusxalash</button>}
    </div>
  );
}
