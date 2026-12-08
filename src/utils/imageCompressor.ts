export interface CompressedImageResult {
  blob: Blob;
  previewUrl: string;
  fileName: string;
  originalSize: number;
  compressedSize: number;
}

const MAX_DIMENSION = 1200;
const QUALITY = 0.82;

export async function compressImageFile(file: File): Promise<CompressedImageResult> {
  const originalSize = file.size;
  const imageBitmap = await loadImageFromFile(file);

  let width = imageBitmap.width;
  let height = imageBitmap.height;

  if (width > MAX_DIMENSION || height > MAX_DIMENSION) {
    if (width >= height) {
      height = Math.round((height * MAX_DIMENSION) / width);
      width = MAX_DIMENSION;
    } else {
      width = Math.round((width * MAX_DIMENSION) / height);
      height = MAX_DIMENSION;
    }
  }

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Canvas 2D context unavailable');
  }

  ctx.drawImage(imageBitmap, 0, 0, width, height);

  let blob = await canvasToBlob(canvas, 'image/webp', QUALITY);
  let extension = 'webp';

  if (!blob || blob.type !== 'image/webp') {
    blob = await canvasToBlob(canvas, 'image/jpeg', 0.84);
    extension = 'jpg';
  }

  if (!blob) {
    throw new Error('Image compression failed');
  }

  const baseName = file.name.replace(/\.[^/.]+$/, '').replace(/[^a-zA-Z0-9_-]/g, '_');
  const fileName = `${Date.now()}_${baseName}.${extension}`;
  const previewUrl = await blobToDataUrl(blob);

  return {
    blob,
    previewUrl,
    fileName,
    originalSize,
    compressedSize: blob.size,
  };
}

function loadImageFromFile(file: File): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      resolve(img);
    };
    img.onerror = (err) => {
      URL.revokeObjectURL(url);
      reject(err);
    };
    img.src = url;
  });
}

function canvasToBlob(
  canvas: HTMLCanvasElement,
  mimeType: string,
  quality: number
): Promise<Blob | null> {
  return new Promise((resolve) => {
    canvas.toBlob((blob) => resolve(blob), mimeType, quality);
  });
}

function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = reject;
    reader.readAsDataURL(blob);
  });
}
