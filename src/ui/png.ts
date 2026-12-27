/**
 * SVG to PNG conversion for graph downloads (backlog B-10, FR-28).
 * Uses the browser image and canvas APIs only; no dependency.
 */

function svgSize(svg: string): { width: number; height: number } {
  const width = /\swidth="([\d.]+)"/.exec(svg);
  const height = /\sheight="([\d.]+)"/.exec(svg);
  return {
    width: width ? Number(width[1]) : 560,
    height: height ? Number(height[1]) : 332,
  };
}

/** Draw an SVG document onto a canvas and encode it as a PNG blob. */
export async function svgToPngBlob(svg: string, scale = 2): Promise<Blob> {
  const { width, height } = svgSize(svg);
  const url = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml;charset=utf-8' }));
  try {
    const image = new Image();
    await new Promise<void>((resolve, reject) => {
      image.onload = () => resolve();
      image.onerror = () => reject(new Error('the graph could not be drawn'));
      image.src = url;
    });
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(width * scale));
    canvas.height = Math.max(1, Math.round(height * scale));
    const context = canvas.getContext('2d');
    if (!context) throw new Error('this browser has no 2D canvas');
    context.fillStyle = '#ffffff';
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.drawImage(image, 0, 0, canvas.width, canvas.height);
    return await new Promise<Blob>((resolve, reject) => {
      canvas.toBlob((blob) => {
        if (blob) resolve(blob);
        else reject(new Error('the PNG could not be encoded'));
      }, 'image/png');
    });
  } finally {
    URL.revokeObjectURL(url);
  }
}
