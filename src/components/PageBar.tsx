import { BackLink } from './BackLink';

export function PageBar({ title, fallback = '/' }: { title: string; fallback?: string }) {
  return (
    <header className="page-bar sticky z-30 grid items-center">
      <BackLink compact fallback={fallback} />
      <h1>{title}</h1>
    </header>
  );
}
