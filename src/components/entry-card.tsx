'use client';

import { useRouter } from 'next/navigation';

export interface EntryCardData {
  id: string;
  name: string;
  composed_svg: string | null;
  updated_at: string;
  design: Record<string, unknown>;
  author?: { username: string; display_name: string };
}

interface EntryCardProps {
  entry: EntryCardData;
  showAuthor?: boolean;
  showRibDownload?: boolean;
}

export function EntryCard({ entry, showAuthor = false, showRibDownload = false }: EntryCardProps) {
  const router = useRouter();

  async function handleDownloadRib() {
    // Dynamically load rib tool generator
    const { generateRibSVG } = await import('@/lib/export/rib-tool');
    const design = entry.design as {
      vessel?: { wallThicknessMm?: number; floorThicknessMm?: number; rimDiameterMm?: number };
      foot?: { heightMm?: number; diameterMm?: number };
      meta?: { name?: string };
    };

    const vessel = design.vessel ?? {};
    const foot = design.foot ?? {};

    // Reconstruct minimal bowl geometry from saved design
    // The saved design has the assembled profile data — we need to reconstruct a minimal version
    const bowl = {
      footH: foot.heightMm ?? 5,
      floorT: vessel.floorThicknessMm ?? 5,
      inner: [] as [number, number][],
      outer: [] as [number, number][],
      footOuter: (foot.diameterMm ?? 60) / 2,
      rim: vessel.rimDiameterMm ?? 100,
    };

    // Try to get profile from the design — assemble it client-side
    try {
      const { composeAssembly } = await import('@/lib/geometry/assembly');
      const { deserialize, serialize } = await import('@/lib/utils/design-serializer');
      const fullDesign = deserialize(JSON.stringify(entry.design));
      const assembly = composeAssembly(fullDesign);
      const primary = assembly.profiles[0];
      if (primary) {
        bowl.inner = primary.innerWall;
        bowl.outer = primary.outerWall;
        bowl.footH = fullDesign.foot.heightMm;
        bowl.floorT = fullDesign.vessel.floorThicknessMm;
        bowl.footOuter = fullDesign.foot.diameterMm / 2;
        bowl.rim = fullDesign.vessel.rimDiameterMm;

        // Need serialize imported but not used — keep minimal
        void serialize;
      }
    } catch {
      // If assembly fails, skip — rib download won't produce a useful result
      return;
    }

    const params = {
      name: design.meta?.name ?? entry.name,
      wallThickness: vessel.wallThicknessMm ?? 5,
    };

    const svgString = generateRibSVG([bowl], params, 5);
    const blob = new Blob([svgString], { type: 'image/svg+xml' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${entry.name || 'rib'}-rib.svg`;
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="flex flex-col border border-[var(--border)] rounded-sm overflow-hidden hover:border-[var(--accent)] transition-colors">
      <button
        onClick={() => router.push(`/design?id=${entry.id}`)}
        className="flex flex-col cursor-pointer text-left"
      >
        <div className="aspect-[3/4] bg-[var(--paper-warm)] flex items-center justify-center p-2">
          {entry.composed_svg ? (
            <div
              className="w-full h-full"
              dangerouslySetInnerHTML={{ __html: entry.composed_svg }}
            />
          ) : (
            <div className="w-full h-full border border-dashed border-[var(--ink-faint)] flex items-center justify-center">
              <span className="text-[10px] font-[family-name:var(--font-ibm-plex-mono)] text-[var(--ink-faint)]">
                {entry.name}
              </span>
            </div>
          )}
        </div>
      </button>
      <div className="px-2 py-1.5 border-t border-[var(--border)]">
        <p className="text-[10px] font-[family-name:var(--font-ibm-plex-mono)] text-[var(--text)] truncate">
          {entry.name}
        </p>
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-1.5">
            {showAuthor && entry.author && (
              <button
                onClick={() => router.push(`/profile/${entry.author!.username}`)}
                className="text-[8px] font-[family-name:var(--font-ibm-plex-mono)] text-[var(--accent)] hover:underline cursor-pointer"
              >
                {entry.author.display_name || entry.author.username}
              </button>
            )}
            <p className="text-[8px] font-[family-name:var(--font-ibm-plex-mono)] text-[var(--text-muted)]">
              {new Date(entry.updated_at).toLocaleDateString()}
            </p>
          </div>
          {showRibDownload && (
            <button
              onClick={handleDownloadRib}
              className="text-[8px] font-[family-name:var(--font-ibm-plex-mono)] text-[var(--text-secondary)] hover:text-[var(--text)] cursor-pointer"
              title="Download rib tool SVG"
            >
              Rib
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
