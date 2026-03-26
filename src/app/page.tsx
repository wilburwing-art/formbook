import Link from 'next/link';
import { HeroPreview } from '@/components/hero-preview';

export default function Home() {
  return (
    <div className="min-h-screen bg-[var(--paper)]">
      {/* Hero */}
      <section className="px-4 pt-16 pb-12 text-center">
        <h1 className="font-[family-name:var(--font-fraunces)] text-4xl md:text-5xl text-[var(--text)] mb-4">
          Formbook
        </h1>
        <p className="font-[family-name:var(--font-ibm-plex-mono)] text-sm md:text-base text-[var(--text-secondary)] mb-3">
          A potter&apos;s studio journal
        </p>
        <p className="font-[family-name:var(--font-ibm-plex-mono)] text-xs text-[var(--text-muted)] mb-8 max-w-md mx-auto leading-relaxed">
          Document your forms. Build a personal archive of profiles, dimensions,
          clay bodies, and firing notes. Export rib tools ready for the laser cutter.
          The journal entry is the product.
        </p>

        <div className="flex gap-3 justify-center mb-12">
          <Link
            href="/design"
            className="px-5 py-2.5 text-sm font-[family-name:var(--font-ibm-plex-mono)] bg-[var(--ink)] text-[var(--paper)] rounded-sm hover:opacity-90 transition-opacity"
          >
            Get started
          </Link>
          <Link
            href="/feed"
            className="px-5 py-2.5 text-sm font-[family-name:var(--font-ibm-plex-mono)] border border-[var(--border)] text-[var(--text)] rounded-sm hover:bg-[var(--border)] transition-colors"
          >
            Browse forms
          </Link>
        </div>

        {/* Live composed page preview */}
        <div className="max-w-3xl mx-auto opacity-90 pointer-events-none">
          <HeroPreview />
        </div>
      </section>

      {/* Features */}
      <section className="px-4 py-16 bg-[var(--paper-warm)]">
        <div className="max-w-4xl mx-auto">
          <div className="grid md:grid-cols-3 gap-10">
            <div className="text-center md:text-left">
              <h3 className="font-[family-name:var(--font-fraunces)] text-lg text-[var(--text)] mb-2">
                Document your forms
              </h3>
              <p className="font-[family-name:var(--font-ibm-plex-mono)] text-xs text-[var(--text-secondary)] leading-relaxed">
                Profile editor with 130+ preset forms. Adjust height, rim diameter,
                wall thickness, foot style. Cross-section and isometric views render
                in real time as you design.
              </p>
            </div>

            <div className="text-center md:text-left">
              <h3 className="font-[family-name:var(--font-fraunces)] text-lg text-[var(--text)] mb-2">
                Export rib tools
              </h3>
              <p className="font-[family-name:var(--font-ibm-plex-mono)] text-xs text-[var(--text-secondary)] leading-relaxed">
                Every form generates a laser-cutter-ready rib tool SVG at 1:1 scale.
                Beech wood manufacturing specs included. Send the file directly to
                a cutting service.
              </p>
            </div>

            <div className="text-center md:text-left">
              <h3 className="font-[family-name:var(--font-fraunces)] text-lg text-[var(--text)] mb-2">
                Share your work
              </h3>
              <p className="font-[family-name:var(--font-ibm-plex-mono)] text-xs text-[var(--text-secondary)] leading-relaxed">
                Make entries public to share the full chain: inspiration, technical
                drawings, fired results. Other potters can save your forms, use them
                as templates, and download your rib tools.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* How it works */}
      <section className="px-4 py-16">
        <div className="max-w-2xl mx-auto text-center">
          <h2 className="font-[family-name:var(--font-fraunces)] text-2xl text-[var(--text)] mb-8">
            How it works
          </h2>
          <div className="flex flex-col gap-6 text-left">
            {[
              { step: '1', title: 'Choose a form', desc: 'Start from 130+ preset profiles or draw your own custom curve.' },
              { step: '2', title: 'Set your parameters', desc: 'Adjust dimensions, clay body, glaze, firing notes. The composed page updates live.' },
              { step: '3', title: 'Save to your library', desc: 'Every entry is a journal page: isometric view, cross-section, dimensions, rib silhouette.' },
              { step: '4', title: 'Export and make', desc: 'Download the rib tool SVG for laser cutting. Print the journal page. Share with other potters.' },
            ].map((item) => (
              <div key={item.step} className="flex gap-4 items-start">
                <span className="shrink-0 w-7 h-7 flex items-center justify-center rounded-full bg-[var(--ink)] text-[var(--paper)] font-[family-name:var(--font-ibm-plex-mono)] text-xs">
                  {item.step}
                </span>
                <div>
                  <h4 className="font-[family-name:var(--font-fraunces)] text-base text-[var(--text)] mb-0.5">
                    {item.title}
                  </h4>
                  <p className="font-[family-name:var(--font-ibm-plex-mono)] text-xs text-[var(--text-secondary)] leading-relaxed">
                    {item.desc}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Bottom CTA */}
      <section className="px-4 py-16 bg-[var(--paper-warm)] text-center">
        <h2 className="font-[family-name:var(--font-fraunces)] text-2xl text-[var(--text)] mb-3">
          Start documenting your forms
        </h2>
        <p className="font-[family-name:var(--font-ibm-plex-mono)] text-xs text-[var(--text-muted)] mb-6">
          No account needed to start designing. Sign in to save.
        </p>
        <Link
          href="/design"
          className="inline-block px-6 py-3 text-sm font-[family-name:var(--font-ibm-plex-mono)] bg-[var(--ink)] text-[var(--paper)] rounded-sm hover:opacity-90 transition-opacity"
        >
          Open the workspace
        </Link>
      </section>
    </div>
  );
}
