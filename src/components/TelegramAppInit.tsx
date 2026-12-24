'use client';

import { useEffect } from 'react';
import { initTelegramApp } from '@/lib/telegram';

export function TelegramAppInit() {
  useEffect(() => { initTelegramApp(); }, []);
  return null;
}
