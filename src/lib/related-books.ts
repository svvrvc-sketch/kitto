import type { Book } from '@/types/book';

function normalize(value?: string) {
  return (value || '').trim().toLowerCase().replace(/[‘’ʻʼ`]/g, "'").replace(/\s+/g, ' ');
}

function genre(book: Book) {
  return [normalize(book.category), normalize(book.genre)]
    .find(value => value && !['boshqa', 'boshqalar', "noma'lum"].includes(value));
}

export function relatedBooks(book: Book, books: Book[], blocked: readonly string[]) {
  const author = normalize(book.author);
  const knownAuthor = author && !["noma'lum", "muallif ko'rsatilmagan", "muallif noma'lum", '-'].includes(author);
  const category = genre(book);
  return books
    .filter(item => item.id !== book.id && item.status === 'active' &&
      !item.isCompleted && !blocked.includes(item.ownerId))
    .map(item => ({
      item,
      score: (knownAuthor && normalize(item.author) === author ? 2 : 0) +
        (category && genre(item) === category ? 1 : 0),
    }))
    .filter(match => match.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, 4)
    .map(match => match.item);
}
