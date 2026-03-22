export async function svgToPng(svgString: string, scale = 2): Promise<Blob> {
  // Primary path: resvg-js (WASM)
  try {
    const { Resvg } = await import(/* webpackIgnore: true */ '@resvg/resvg-js');
    const resvg = new Resvg(svgString, {
      fitTo: { mode: 'zoom' as const, value: scale },
    });
    const pngData = resvg.render();
    const pngBuffer = pngData.asPng();
    console.log('[screenshot] Used resvg-js path');
    return new Blob([new Uint8Array(pngBuffer)], { type: 'image/png' });
  } catch {
    // Fallback: canvas
    console.log('[screenshot] Falling back to canvas path');
    return canvasFallback(svgString, scale);
  }
}

async function canvasFallback(svgString: string, scale: number): Promise<Blob> {
  const blob = new Blob([svgString], { type: 'image/svg+xml;charset=utf-8' });
  const url = URL.createObjectURL(blob);

  const img = new Image();
  await new Promise<void>((resolve, reject) => {
    img.onload = () => resolve();
    img.onerror = () => reject(new Error('SVG rendering failed — fonts may not have loaded'));
    img.src = url;
  });

  const canvas = document.createElement('canvas');
  canvas.width = img.width * scale;
  canvas.height = img.height * scale;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D context unavailable');

  ctx.scale(scale, scale);
  ctx.drawImage(img, 0, 0);
  URL.revokeObjectURL(url);

  return new Promise((resolve, reject) => {
    canvas.toBlob((b) => {
      if (b) resolve(b);
      else reject(new Error('Canvas toBlob failed'));
    }, 'image/png');
  });
}
