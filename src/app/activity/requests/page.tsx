import { redirect } from 'next/navigation';

export default function Page() {
  redirect('/wishlist?tab=requests');
}
