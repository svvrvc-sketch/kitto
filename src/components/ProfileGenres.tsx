'use client';

import { useState } from 'react';
import Link from 'next/link';
import { ChevronDown, ChevronUp, Compass } from 'lucide-react';

export function ProfileGenres({ genres }: { genres: string[] }) {
  const [expanded, setExpanded] = useState(false);
  const items = Array.from(new Set(genres.map(g => g.trim()).filter(Boolean)));
  if (!items.length) return null;
  const remaining = items.length - 2;
  return (
    <div className="profile-genres">
      <dt><Compass size={16} aria-hidden />Sevimli janrlar
        {remaining > 0 && (
          <button type="button" aria-expanded={expanded}
            aria-label={expanded ? 'Janrlarni yig‘ish' : 'Yana ' + remaining + ' ta janrni ko‘rsatish'}
            onClick={() => setExpanded(value => !value)}>
            {expanded ? <>Yig‘ish <ChevronUp size={15}/></> : <>+{remaining} <ChevronDown size={15}/></>}
          </button>
        )}
      </dt>
      <dd>
        {(expanded ? items : items.slice(0, 2)).map(genre => (
          <Link key={genre} href={'/catalog?genre=' + encodeURIComponent(genre)} prefetch={false}>
            {genre}
          </Link>
        ))}
      </dd>
    </div>
  );
}
