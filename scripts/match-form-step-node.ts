import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import * as os from 'os';
import * as fs from 'fs';
import * as path from 'path';

import { designReducer } from '../src/lib/geometry/reducer';
import { createDefaultDesign, composeAssembly } from '../src/lib/geometry/assembly';
import { computeVolumes } from '../src/lib/geometry/volumes';
import { resolveCssVarsWithFonts } from '../src/lib/export/svg';
import { ComposedPage } from '../src/components/design/renderers/composed-page';

/**
 * Node-only match-form step. No Chromium, no dev server.
 *
 * Runs the design reducer, computes geometry, renders the composed page
 * SVG via renderToStaticMarkup, and optionally converts to PNG via resvg-js.
 *
 * Drop-in replacement for match-form-step.ts — same CLI args, same JSON output.
 *
 * Usage:
 *   npx tsx scripts/match-form-step-node.ts \
 *     --actions '[{"type":"SET_PROFILE","profileKey":"mug"}]' \
 *     --screenshot /tmp/formbook-match/verify.png
 */

interface StepResult {
  ok: boolean;
  geometry?: Record<string, unknown>;
  screenshotPath?: string;
  svgLength?: number;
  memoryMB: { systemFree: number; nodeHeap: number };
  durationMs: number;
  error?: string;
  message?: string;
}

function parseArgs() {
  const args = process.argv.slice(2);
  let actions = '[]';
  let screenshot = '';

  for (let i = 0; i < args.length; i++) {
    switch (args[i]) {
      case '--actions': actions = args[++i] ?? '[]'; break;
      case '--screenshot': screenshot = args[++i] ?? ''; break;
      // --view and --timeout accepted for CLI compat but ignored (no browser)
      case '--view': i++; break;
      case '--timeout': i++; break;
    }
  }

  return { actions, screenshot };
}

function memoryMB() {
  return {
    systemFree: Math.round(os.freemem() / 1024 / 1024),
    nodeHeap: Math.round(process.memoryUsage().heapUsed / 1024 / 1024),
  };
}

function output(result: StepResult) {
  process.stdout.write(JSON.stringify(result) + '\n');
  process.exit(result.ok ? 0 : 1);
}

async function run() {
  const start = Date.now();
  const { actions: actionsJson, screenshot } = parseArgs();

  // Parse actions
  let parsedActions: Array<Record<string, unknown>>;
  try {
    parsedActions = JSON.parse(actionsJson);
    if (!Array.isArray(parsedActions)) throw new Error('actions must be an array');
  } catch (e) {
    output({
      ok: false, error: 'DISPATCH_ERROR',
      message: `Invalid --actions JSON: ${(e as Error).message}`,
      memoryMB: memoryMB(), durationMs: Date.now() - start,
    });
    return;
  }

  // Run actions through reducer
  let design = createDefaultDesign();
  for (const action of parsedActions) {
    try {
      design = designReducer(design, action as Parameters<typeof designReducer>[1]);
    } catch (e) {
      output({
        ok: false, error: 'DISPATCH_ERROR',
        message: `Failed dispatching ${JSON.stringify(action).slice(0, 100)}: ${(e as Error).message}`,
        memoryMB: memoryMB(), durationMs: Date.now() - start,
      });
      return;
    }
  }

  // Compute derived state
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

  // Render composed page SVG
  const rawSvg = renderToStaticMarkup(
    React.createElement(ComposedPage, {
      assembly,
      design,
      volumes,
      profile,
    }),
  );

  // Resolve CSS variables and embed fonts
  const svg = await resolveCssVarsWithFonts(rawSvg, 'light');

  // Extract geometry for output
  const body = design.vessel;
  const geometry = {
    heightMm: body.heightMm,
    rimDiameterMm: body.rimDiameterMm,
    baseDiameterMm: body.baseDiameterMm,
    wallThicknessMm: body.wallThicknessMm,
    floorThicknessMm: body.floorThicknessMm,
    customPoints: body.customPoints,
    foot: design.foot,
    rim: design.rim,
    handle: design.handle ?? null,
    lid: design.lid ?? null,
    spout: design.spout ?? null,
  };

  // Screenshot to PNG if requested
  let screenshotPath: string | undefined;
  if (screenshot) {
    const { Resvg } = await import('@resvg/resvg-js');
    const resvg = new Resvg(svg, { fitTo: { mode: 'zoom', value: 2 } });
    const pngData = resvg.render();
    const pngBuffer = pngData.asPng();

    const dir = path.dirname(screenshot);
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(screenshot, pngBuffer);
    screenshotPath = screenshot;
  }

  output({
    ok: true,
    geometry,
    screenshotPath,
    svgLength: svg.length,
    memoryMB: memoryMB(),
    durationMs: Date.now() - start,
  });
}

run();
