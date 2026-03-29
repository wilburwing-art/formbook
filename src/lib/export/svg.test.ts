import { describe, it, expect } from 'vitest';
import { resolveCssVars } from './svg';

describe('resolveCssVars', () => {
  const testSvg = `<svg>
    <rect fill="var(--paper)" stroke="var(--ink)" stroke-width="var(--stroke-outline)"/>
    <line stroke="var(--ink-light)" stroke-dasharray="var(--dash-construction)"/>
    <text font-family="var(--font-mono)" fill="var(--text)">Hello</text>
  </svg>`;

  it('resolves light theme tokens', () => {
    const result = resolveCssVars(testSvg, 'light');
    expect(result).toContain('fill="#ffffff"');
    expect(result).toContain('stroke="#1c1917"');
    expect(result).toContain('stroke-width="2.0"');
    expect(result).toContain('stroke="#57534e"');
    expect(result).toContain('stroke-dasharray="4 4"');
    expect(result).toContain("font-family=\"'IBM Plex Mono', 'Menlo', monospace\"");
    expect(result).not.toContain('var(');
  });

  it('resolves dark theme tokens', () => {
    const result = resolveCssVars(testSvg, 'dark');
    expect(result).toContain('fill="#0c0a09"');
    expect(result).toContain('stroke="#e7e5e4"');
    expect(result).not.toContain('var(');
  });

  it('preserves fallback values for unknown tokens', () => {
    const svg = '<rect fill="var(--unknown, #ff0000)"/>';
    const result = resolveCssVars(svg, 'light');
    expect(result).toContain('#ff0000');
  });

  it('preserves original var() for unknown tokens without fallback', () => {
    const svg = '<rect fill="var(--unknown)"/>';
    const result = resolveCssVars(svg, 'light');
    expect(result).toContain('var(--unknown)');
  });

  it('resolves all stroke weight tokens', () => {
    const svg = `
      <line stroke-width="var(--stroke-outline)"/>
      <line stroke-width="var(--stroke-structural)"/>
      <line stroke-width="var(--stroke-construction)"/>
      <line stroke-width="var(--stroke-annotation)"/>
    `;
    const result = resolveCssVars(svg, 'light');
    expect(result).toContain('stroke-width="2.0"');
    expect(result).toContain('stroke-width="1.0"');
    expect(result).toContain('stroke-width="0.4"');
    expect(result).toContain('stroke-width="0.3"');
  });

  it('resolves set-fill tokens', () => {
    const svg = '<rect fill="var(--set-fill-1)"/><rect fill="var(--set-fill-2)"/>';
    const result = resolveCssVars(svg, 'light');
    expect(result).toContain('rgba(192, 120, 90, 0.12)');
    expect(result).toContain('rgba(120, 150, 100, 0.12)');
    expect(result).not.toContain('var(');
  });

  it('handles multiple var() on one line', () => {
    const svg = '<rect fill="var(--paper)" stroke="var(--ink)"/>';
    const result = resolveCssVars(svg, 'light');
    expect(result).toContain('fill="#ffffff"');
    expect(result).toContain('stroke="#1c1917"');
  });

  it('returns unchanged string when no var() present', () => {
    const svg = '<rect fill="#000" stroke="red"/>';
    expect(resolveCssVars(svg, 'light')).toBe(svg);
  });
});
