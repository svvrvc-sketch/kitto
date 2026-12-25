import type { Book, SwapType } from '@/types/book';

export const listingNames: Record<SwapType, string> = {
  sale: 'Sotuv',
  gift: 'Hadya',
  permanent: 'Almashuv',
  rent: 'Ijara',
  temporary: 'Bepul mutolaa',
};
export function listingType(value: string | null): SwapType | undefined {
  return value && Object.prototype.hasOwnProperty.call(listingNames, value)
    ? (value as SwapType)
    : undefined;
}
export function priced(type?: string) {
  return type === 'sale' || type === 'rent';
}
export function exchangeable(book: Book) {
  return (
    !priced(book.swapTerm?.type) &&
    book.swapTerm?.type !== 'gift' &&
    book.type !== 'gift'
  );
}
export function priceLabel(type: SwapType, price?: number) {
  if (!priced(type) || !Number.isSafeInteger(price) || !price || price < 1)
    return '';
  return (
    String(price).replace(/\B(?=(\d{3})+(?!\d))/g, ' ') +
    (type === 'rent' ? ' so‘m/kun' : ' so‘m')
  );
}
