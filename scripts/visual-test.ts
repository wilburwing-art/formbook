/**
 * Visual regression test — generates a contact sheet of every view and
 * configuration, entirely via Node (no dev server, no browser).
 *
 * Usage:
 *   npx tsx scripts/visual-test.ts [--out /path/to/output]
 *
 * Output: an HTML file with inline PNGs that you open in Preview or any
 * browser. The dev server is NOT needed — this runs the same React
 * renderers server-side via renderToStaticMarkup + resvg-js.
 *
 * Memory: ~20MB per render. Safe on 16GB machines.
 */

import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import * as fs from 'fs';
import * as path from 'path';

import { designReducer } from '../src/lib/geometry/reducer';
import { createDefaultDesign, composeAssembly } from '../src/lib/geometry/assembly';
import { computeVolumes } from '../src/lib/geometry/volumes';
import { resolveCssVarsWithFonts } from '../src/lib/export/svg';
import { ComposedPage } from '../src/components/design/renderers/composed-page';
import { CrossSection } from '../src/components/design/renderers/cross-section';
import { IsometricView } from '../src/components/design/renderers/isometric-view';
import { ElevationView } from '../src/components/design/renderers/elevation-view';
import { LIBRARY_PROFILES } from '../src/lib/geometry/profile-library';

// ---------------------------------------------------------------------------
// CLI args
// ---------------------------------------------------------------------------

const outArg = process.argv.indexOf('--out');
const outDir = outArg >= 0 ? process.argv[outArg + 1] : '/tmp/formbook-visual-test';
if (!fs.existsSync(outDir)) fs.mkdirSync(outDir, { recursive: true });

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

interface RenderSpec {
  label: string;
  actions: Array<Record<string, unknown>>;
  views?: ('composed' | 'cross-section' | 'isometric' | 'elevation')[];
}

async function svgToPngBase64(svg: string): Promise<string> {
  const { Resvg } = await import('@resvg/resvg-js');
  const resvg = new Resvg(svg, { fitTo: { mode: 'zoom', value: 1.5 } });
  const pngData = resvg.render();
  return Buffer.from(pngData.asPng()).toString('base64');
}

function applyActions(actions: Array<Record<string, unknown>>) {
  let design = createDefaultDesign();
  for (const action of actions) {
    design = designReducer(design, action as Parameters<typeof designReducer>[1]);
  }
  const assembly = composeAssembly(design);
  const profile = assembly.profiles[0]?.outerWall ?? [];
  const volumes = computeVolumes(
    {
      outer: profile,
      wallThickness: design.vessel.wallThicknessMm,
      foot: {
        outerRadius: design.foot.diameterMm / 2,
        innerRadius: design.foot.innerDiameterMm / 2,
        height: design.foot.heightMm,
      },
      floor: { thickness: design.vessel.floorThicknessMm },
    },
    1,
    design.clayBody.shrinkage,
    design.clayBody.density,
  );
  return { design, assembly, profile, volumes };
}

async function renderView(
  view: string,
  design: ReturnType<typeof applyActions>['design'],
  assembly: ReturnType<typeof applyActions>['assembly'],
  profile: ReturnType<typeof applyActions>['profile'],
  volumes: ReturnType<typeof applyActions>['volumes'],
): Promise<string> {
  let rawSvg: string;
  const W = 400;
  const H = 500;

  switch (view) {
    case 'composed':
      rawSvg = renderToStaticMarkup(
        React.createElement(ComposedPage, { assembly, design, volumes, profile }),
      );
      break;
    case 'cross-section':
      rawSvg = renderToStaticMarkup(
        React.createElement(CrossSection, {
          assembly,
          rimTypeKey: design.rim.typeKey,
          wallThickness: design.vessel.wallThicknessMm,
          rimLipHeight: design.rim.lipHeightMm,
          rimOverhang: design.rim.overHangMm,
          showDims: true,
          showShrinkage: false,
          perforations: design.vessel.perforations,
          width: W,
          height: H,
        }),
      );
      break;
    case 'isometric':
      rawSvg = renderToStaticMarkup(
        React.createElement(IsometricView, {
          assembly,
          profile,
          wallThickness: design.vessel.wallThicknessMm,
          showLid: !!design.lid,
          exploded: false,
          perforations: design.vessel.perforations,
          width: W,
          height: H,
        }),
      );
      break;
    case 'elevation':
      rawSvg = renderToStaticMarkup(
        React.createElement(ElevationView, {
          assembly,
          profile,
          wallThickness: design.vessel.wallThicknessMm,
          showDims: true,
          design,
          volumes,
          width: W,
          height: H,
        }),
      );
      break;
    default:
      throw new Error(`Unknown view: ${view}`);
  }

  const svg = await resolveCssVarsWithFonts(rawSvg, 'light');
  return svgToPngBase64(svg);
}

// ---------------------------------------------------------------------------
// Test matrix
// ---------------------------------------------------------------------------

function buildTestMatrix(): RenderSpec[] {
  const specs: RenderSpec[] = [];

  // Sample profiles across categories
  const sampleProfiles = [
    'tapered-conical-mug', 'cereal-bowl', 'dinner-plate',
    'yeti-rambler-16-cup', 'ginger-jar', 'french-press',
  ].filter((k) => k in LIBRARY_PROFILES);

  for (const key of sampleProfiles) {
    specs.push({
      label: `Profile: ${key}`,
      actions: [{ type: 'SET_PROFILE', profileKey: key }],
      views: ['composed', 'cross-section', 'isometric'],
    });
  }

  // Lid seat types
  const seatTypes = ['cap', 'gallery', 'flange', 'inset', 'plug'] as const;
  for (const seat of seatTypes) {
    specs.push({
      label: `Lid seat: ${seat}`,
      actions: [
        { type: 'SET_BODY', body: { heightMm: 120, rimDiameterMm: 100, baseDiameterMm: 70 } },
        { type: 'SET_LID', lid: {
          style: 'domed', params: {
            heightMm: 20, overlapMm: 5, knobHeightMm: 15, knobDiameterMm: 20,
            seatType: seat, galleryDepthMm: 8, flangeDepthMm: 10, insetDepthMm: 6,
            knobStyle: 'button',
          },
        }},
      ],
      views: ['cross-section'],
    });
  }

  // Lid knob styles
  const knobStyles = ['button', 'mushroom', 'loop', 'sculptural', 'recessed'] as const;
  for (const knob of knobStyles) {
    specs.push({
      label: `Knob: ${knob}`,
      actions: [
        { type: 'SET_BODY', body: { heightMm: 120, rimDiameterMm: 100, baseDiameterMm: 70 } },
        { type: 'SET_LID', lid: {
          style: 'domed', params: {
            heightMm: 20, overlapMm: 5, knobHeightMm: 15, knobDiameterMm: 20,
            seatType: 'cap', knobStyle: knob,
          },
        }},
      ],
      views: ['cross-section'],
    });
  }

  // Rim types
  const rimTypes = ['rounded', 'squared', 'beaded', 'rolled', 'tapered'] as const;
  for (const rim of rimTypes) {
    specs.push({
      label: `Rim: ${rim}`,
      actions: [
        { type: 'SET_RIM', rim: { typeKey: rim, flareMm: 0, lipHeightMm: 4, overHangMm: 1.5 } },
      ],
      views: ['cross-section'],
    });
  }

  return specs;
}

// ---------------------------------------------------------------------------
// Main
// ---------------------------------------------------------------------------

async function main() {
  const specs = buildTestMatrix();
  const rows: string[] = [];
  let total = 0;
  let failures = 0;

  console.log(`Generating ${specs.length} test specs...`);

  for (const spec of specs) {
    const views = spec.views ?? ['composed'];
    const cells: string[] = [];

    try {
      const { design, assembly, profile, volumes } = applyActions(spec.actions);

      for (const view of views) {
        const b64 = await renderView(view, design, assembly, profile, volumes);
        cells.push(`<td><img src="data:image/png;base64,${b64}" style="max-width:300px;max-height:400px"><br><small>${view}</small></td>`);
        total++;
      }
    } catch (e) {
      cells.push(`<td style="color:red">${(e as Error).message}</td>`);
      failures++;
    }

    rows.push(`<tr><td style="vertical-align:top;white-space:nowrap;padding:8px;font-family:monospace;font-size:12px">${spec.label}</td>${cells.join('')}</tr>`);
    process.stdout.write('.');
  }

  console.log(`\n${total} renders, ${failures} failures`);

  const html = `<!DOCTYPE html>
<html><head>
<meta charset="utf-8">
<title>Formbook Visual Test — ${new Date().toISOString().slice(0, 10)}</title>
<style>
  body { font-family: 'IBM Plex Mono', monospace; background: #fafaf9; margin: 20px; }
  table { border-collapse: collapse; }
  td { border: 1px solid #e7e5e4; padding: 4px; vertical-align: top; }
  tr:hover { background: #f5f5f4; }
  h1 { font-family: 'Fraunces', serif; font-size: 18px; }
  .meta { color: #57534e; font-size: 12px; margin-bottom: 16px; }
</style>
</head><body>
<h1>Visual Regression Report</h1>
<div class="meta">${total} renders across ${specs.length} specs. ${failures} failures. Generated ${new Date().toISOString()}</div>
<table>${rows.join('\n')}</table>
</body></html>`;

  const htmlPath = path.join(outDir, 'visual-test.html');
  fs.writeFileSync(htmlPath, html);
  console.log(`Report: ${htmlPath}`);

  // Also write the path to stdout for automation
  process.stdout.write(`\n${htmlPath}\n`);
}

main();
