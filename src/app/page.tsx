import Link from 'next/link';
import { HeroPreview } from '@/components/hero-preview';

export default function Home() {
  return (
    <div className="min-h-screen flex flex-col items-center bg-[var(--paper)] px-4 py-12">
      <main className="max-w-lg text-center mb-8">
        <h1 className="font-[family-name:var(--font-fraunces)] text-3xl text-[var(--text)] mb-4">
          Formbook
        </h1>
        <p className="font-[family-name:var(--font-ibm-plex-mono)] text-sm text-[var(--text-secondary)] mb-2">
          A potter&apos;s studio journal
        </p>
        <p className="font-[family-name:var(--font-ibm-plex-mono)] text-xs text-[var(--text-muted)] mb-8 max-w-sm mx-auto leading-relaxed">
          Document your forms. Build a personal archive of profiles, dimensions,
          clay bodies, and firing notes. The journal entry is the product.
        </p>

        <div className="flex gap-3 justify-center">
          <Link
            href="/design"
            className="px-4 py-2 text-xs font-[family-name:var(--font-ibm-plex-mono)] bg-[var(--ink)] text-[var(--paper)] rounded-sm hover:opacity-90 transition-opacity"
          >
            Get started
          </Link>
          <Link
            href="/library"
            className="px-4 py-2 text-xs font-[family-name:var(--font-ibm-plex-mono)] border border-[var(--border)] text-[var(--text)] rounded-sm hover:bg-[var(--border)] transition-colors"
          >
            My library
          </Link>
        </div>
      </main>

      <HeroPreview />
    </div>
  );
}
