/** Convert an SVG or non-PNG data URL into a clean raster PNG data URL via canvas. */
export async function toRasterPngDataUrl(dataUrl?: string): Promise<string | undefined> {
  if (!dataUrl) return undefined;
  if (/^data:image\/(png|jpeg|jpg|webp);base64,/i.test(dataUrl)) return dataUrl;
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      const canvas = document.createElement('canvas');
      canvas.width = img.width || 595;
      canvas.height = img.height || 842;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        resolve(undefined);
        return;
      }
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(img, 0, 0);
      resolve(canvas.toDataURL('image/png'));
    };
    img.onerror = () => resolve(undefined);
    img.src = dataUrl;
  });
}
