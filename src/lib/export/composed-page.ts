import { resolveCssVarsWithFonts } from './svg';

export async function exportComposedSvgString(
  svgElement: SVGSVGElement,
  theme: 'light' | 'dark',
): Promise<string> {
  const serializer = new XMLSerializer();
  const raw = serializer.serializeToString(svgElement);
  return resolveCssVarsWithFonts(raw, theme);
}
