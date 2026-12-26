import Link from "next/link";
import {
  BookOpen,
  Globe2,
  BriefcaseBusiness,
  Sprout,
  Brain,
  Monitor,
  Landmark,
  Baby,
  Atom,
  Search,
  Languages,
  Library,
  ChevronRight,
  Store,
  BookMarked,
} from "lucide-react";
import { BOOK_CATEGORIES } from "@/lib/book-constants";
import { Sections } from "./Sections";
import styles from "./directory.module.css";

const icons = [
  BookOpen,
  Globe2,
  BriefcaseBusiness,
  Sprout,
  Brain,
  Monitor,
  Landmark,
  Baby,
  Atom,
  Search,
  Languages,
  Library,
];

export function CatalogDirectory() {
  return (
    <div className={styles.directory}>
      <div className={styles.sections}>
        <h2>Bo‘limlar</h2>
        <Link href="/catalog?all=1">
          <Library />
          Barcha kitoblar
          <ChevronRight />
        </Link>
        <Sections />
        <Link href="/shops">
          <Store />
          Kitob do‘konlari
          <ChevronRight />
        </Link>
      </div>
      <div>
        <h2>Janrlar</h2>
        <nav aria-label="Kitob janrlari" className={styles.genres}>
          {BOOK_CATEGORIES.map((name, i) => {
            const Icon = icons[i] ?? BookMarked;
            return (
              <Link
                href={"/catalog?genre=" + encodeURIComponent(name)}
                key={name}
              >
                <span>
                  <Icon />
                </span>
                {name}
                <ChevronRight />
              </Link>
            );
          })}
        </nav>
      </div>
    </div>
  );
}
