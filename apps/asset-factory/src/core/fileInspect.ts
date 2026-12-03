import { inspectWav } from '@aventura/asset-contracts';
import type { AssetRecord, FileFindings } from '@aventura/asset-contracts';

function loadImage(source: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error('La imagen no se pudo decodificar.'));
    image.src = source;
  });
}

function detectTransparency(image: HTMLImageElement): boolean | null {
  try {
    const canvas = document.createElement('canvas');
    canvas.width = Math.min(image.naturalWidth, 512);
    canvas.height = Math.min(image.naturalHeight, 512);
    const context = canvas.getContext('2d', { willReadFrequently: true });
    if (!context) return null;
    context.drawImage(image, 0, 0, canvas.width, canvas.height);
    const data = context.getImageData(0, 0, canvas.width, canvas.height).data;
    const corners = [
      3,
      (canvas.width - 1) * 4 + 3,
      (canvas.height - 1) * canvas.width * 4 + 3,
      (canvas.width * canvas.height - 1) * 4 + 3,
    ];
    if (corners.some((index) => data[index] !== undefined && data[index] < 250)) return true;
    const sampleStep = Math.max(4, Math.floor((canvas.width * canvas.height) / 4096)) * 4;
    for (let index = 3; index < data.length; index += sampleStep) {
      if (data[index] < 250) return true;
    }
    return false;
  } catch {
    return null;
  }
}

export async function inspectAssetFile(asset: AssetRecord): Promise<FileFindings> {
  if (!asset.fileProcessed) throw new Error('El recurso todavía no tiene archivo generado.');
  if (asset.media === 'imagen') {
    const image = await loadImage(asset.fileProcessed);
    return {
      width: image.naturalWidth,
      height: image.naturalHeight,
      transparent: detectTransparency(image),
      format: asset.fileProcessed.startsWith('data:image/png') ? 'png' : 'png',
    };
  }
  const response = await fetch(asset.fileProcessed);
  const bytes = new Uint8Array(await response.arrayBuffer());
  const info = inspectWav(bytes);
  if (!info) throw new Error('El archivo de audio no es un WAV válido.');
  return {
    durationSeconds: Number(info.durationSeconds.toFixed(3)),
    format: 'wav',
  };
}
