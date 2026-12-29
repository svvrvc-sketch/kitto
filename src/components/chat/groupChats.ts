import type { ChatThread } from '@/types/chat';

// Keep the original book thread for writes, proposals and old notification links.
export function groupChats(threads: ChatThread[], user: string, selected: string | null) {
  const groups = new Map<string, ChatThread[]>();
  if (user) for (const t of threads) {
    const peer = t.initiatorId === user ? t.ownerId : t.ownerId === user ? t.initiatorId : '';
    if (!peer) continue;
    const group = groups.get(peer);
    if (group) group.push(t);
    else groups.set(peer, [t]);
  }
  return Array.from(groups, ([peer, books]) => {
    books.sort((a,b) => Date.parse(b.updatedAt) - Date.parse(a.updatedAt));
    const current = books.find(t => t.id === selected) ?? books[0];
    const messages = books.flatMap(t => t.messages.map(m => ({...m, conversationId:t.id})));
    messages.sort((a,b) => Date.parse(a.createdAt) - Date.parse(b.createdAt));
    return {
      ...current, peer, books, messages,
      updatedAt: books[0].updatedAt,
      ids: books.map(t=>t.id),
      bookCount: new Set(books.map(t=>t.bookId)).size
    };
  }).sort((a,b) => Date.parse(b.updatedAt) - Date.parse(a.updatedAt));
}
