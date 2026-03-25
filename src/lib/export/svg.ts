// Static token maps for light and dark themes
const LIGHT_TOKENS: Record<string, string> = {
  '--ink': '#1c1917',
  '--ink-light': '#57534e',
  '--ink-faint': '#a8a29e',
  '--paper': '#ffffff',
  '--paper-warm': '#fafaf9',
  '--stroke-outline': '2.0',
  '--stroke-structural': '1.0',
  '--stroke-construction': '0.4',
  '--stroke-annotation': '0.3',
  '--dash-construction': '4 4',
  '--font-mono': "'IBM Plex Mono', 'Menlo', monospace",
  '--font-serif': "'Fraunces', 'Georgia', serif",
  '--accent': '#c0785a',
  '--text': '#1c1917',
  '--text-secondary': '#57534e',
  '--text-muted': '#a8a29e',
  '--surface': '#ffffff',
  '--border': '#e7e5e4',
  '--set-fill-1': 'rgba(192, 120, 90, 0.12)',
  '--set-fill-2': 'rgba(120, 150, 100, 0.12)',
  '--set-fill-3': 'rgba(180, 155, 80, 0.12)',
  '--set-fill-4': 'rgba(140, 110, 160, 0.12)',
  '--set-fill-5': 'rgba(100, 140, 160, 0.12)',
  '--set-fill-6': 'rgba(170, 100, 110, 0.12)',
};

const DARK_TOKENS: Record<string, string> = {
  '--ink': '#e7e5e4',
  '--ink-light': '#a8a29e',
  '--ink-faint': '#57534e',
  '--paper': '#0c0a09',
  '--paper-warm': '#1c1917',
  '--stroke-outline': '2.0',
  '--stroke-structural': '1.0',
  '--stroke-construction': '0.4',
  '--stroke-annotation': '0.3',
  '--dash-construction': '4 4',
  '--font-mono': "'IBM Plex Mono', 'Menlo', monospace",
  '--font-serif': "'Fraunces', 'Georgia', serif",
  '--accent': '#d4896a',
  '--text': '#e7e5e4',
  '--text-secondary': '#a8a29e',
  '--text-muted': '#57534e',
  '--surface': '#1c1917',
  '--border': '#44403c',
  '--set-fill-1': 'rgba(212, 137, 106, 0.18)',
  '--set-fill-2': 'rgba(140, 170, 120, 0.18)',
  '--set-fill-3': 'rgba(200, 175, 100, 0.18)',
  '--set-fill-4': 'rgba(160, 130, 180, 0.18)',
  '--set-fill-5': 'rgba(120, 160, 180, 0.18)',
  '--set-fill-6': 'rgba(190, 120, 130, 0.18)',
};

/**
 * Resolves all var(--token) references in an SVG string to their computed hex values.
 * Synchronous — does not embed fonts.
 */
export function resolveCssVars(
  svgString: string,
  theme: 'light' | 'dark',
): string {
  const tokens = theme === 'light' ? LIGHT_TOKENS : DARK_TOKENS;

  return svgString.replace(/var\(([^)]+)\)/g, (match, content) => {
    const parts = content.split(',').map((s: string) => s.trim());
    const varName = parts[0];
    const fallback = parts[1];
    return tokens[varName] ?? fallback ?? match;
  });
}

/**
 * Resolves CSS vars and embeds fonts (base64) for fully self-contained SVG export.
 * Async because font data is lazy-loaded.
 */
export async function resolveCssVarsWithFonts(
  svgString: string,
  theme: 'light' | 'dark',
): Promise<string> {
  let resolved = resolveCssVars(svgString, theme);

  const { getFontFaceDeclarations } = await import('./fonts');
  const fontStyle = getFontFaceDeclarations();
  resolved = resolved.replace(/(<svg[^>]*>)/, `$1<defs><style>${fontStyle}</style></defs>`);

  return resolved;
}
