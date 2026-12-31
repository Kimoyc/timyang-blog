import { bytesToBase64, rgbaToThumbHash } from './thumbhash';

type LoadedImage = {
  source: CanvasImageSource;
  width: number;
  height: number;
  cleanup: () => void;
};

function loadWithImageElement(file: File, src: string, revoke?: () => void): Promise<LoadedImage> {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.decoding = 'async';
    image.onload = () => {
      if (!image.naturalWidth || !image.naturalHeight) {
        revoke?.();
        reject(new Error('无法读取这张图片，请换一张 JPG/PNG 图片重试。'));
        return;
      }
      resolve({
        source: image,
        width: image.naturalWidth,
        height: image.naturalHeight,
        cleanup: () => revoke?.(),
      });
    };
    image.onerror = () => {
      revoke?.();
      reject(new Error('无法读取这张图片，请换一张 JPG/PNG 图片重试。'));
    };
    image.src = src;
  });
}

function readFileAsDataUrl(file: File) {
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error('无法读取这张图片，请重试。'));
    reader.readAsDataURL(file);
  });
}

async function loadImage(file: File): Promise<LoadedImage> {
  // Chrome / Edge / Android support createImageBitmap, but some mobile Safari versions reject it for HEIC or large photos.
  if (typeof createImageBitmap === 'function') {
    try {
      const bitmap = await createImageBitmap(file);
      if (bitmap.width && bitmap.height) {
        return {
          source: bitmap,
          width: bitmap.width,
          height: bitmap.height,
          cleanup: () => bitmap.close?.(),
        };
      }
      bitmap.close();
    } catch {
      // Fall through to the <img> decoder used by mobile Safari.
    }
  }

  const objectUrl = URL.createObjectURL(file);
  try {
    return await loadWithImageElement(file, objectUrl, () => URL.revokeObjectURL(objectUrl));
  } catch {
    URL.revokeObjectURL(objectUrl);
    return loadWithImageElement(file, await readFileAsDataUrl(file));
  }
}

async function encodeJpeg(canvas: HTMLCanvasElement, quality: number): Promise<Blob | null> {
  if (typeof canvas.toBlob === 'function') {
    const blob = await new Promise<Blob | null>((resolve) => {
      try {
        canvas.toBlob(resolve, 'image/jpeg', quality);
      } catch {
        resolve(null);
      }
    });
    if (blob && blob.size) return blob;
  }
  try {
    const dataUrl = canvas.toDataURL('image/jpeg', quality);
    const base64 = dataUrl.split(',')[1];
    if (!base64) return null;
    const binary = atob(base64);
    const bytes = new Uint8Array(binary.length);
    for (let index = 0; index < binary.length; index += 1) bytes[index] = binary.charCodeAt(index);
    return new Blob([bytes], { type: 'image/jpeg' });
  } catch {
    return null;
  }
}

export async function preparePhoto(file: File) {
  const loaded = await loadImage(file);
  try {
    let thumbhash = '';
    for (const maxSize of [1440, 1080, 800]) {
      const scale = Math.min(1, maxSize / Math.max(loaded.width, loaded.height));
      const canvas = document.createElement('canvas');
      canvas.width = Math.max(1, Math.round(loaded.width * scale));
      canvas.height = Math.max(1, Math.round(loaded.height * scale));
      const context = canvas.getContext('2d', { alpha: false });
      if (!context) throw new Error('浏览器无法处理这张照片。');
      context.fillStyle = 'white';
      context.fillRect(0, 0, canvas.width, canvas.height);
      context.drawImage(loaded.source, 0, 0, canvas.width, canvas.height);

      if (!thumbhash) {
        const thumbScale = Math.min(1, 100 / Math.max(canvas.width, canvas.height));
        const thumbCanvas = document.createElement('canvas');
        thumbCanvas.width = Math.max(1, Math.round(canvas.width * thumbScale));
        thumbCanvas.height = Math.max(1, Math.round(canvas.height * thumbScale));
        const thumbContext = thumbCanvas.getContext('2d', { willReadFrequently: true });
        if (!thumbContext) throw new Error('浏览器无法生成照片占位图。');
        thumbContext.drawImage(canvas, 0, 0, thumbCanvas.width, thumbCanvas.height);
        const thumbPixels = thumbContext.getImageData(0, 0, thumbCanvas.width, thumbCanvas.height).data;
        thumbhash = bytesToBase64(rgbaToThumbHash(thumbCanvas.width, thumbCanvas.height, thumbPixels));
      }

      for (const quality of [0.82, 0.65, 0.48, 0.35]) {
        const jpeg = await encodeJpeg(canvas, quality);
        if (jpeg && jpeg.size <= 1_000_000) return { blob: jpeg, thumbhash };
      }
    }
    throw new Error('照片压缩后仍超过 1 MB，请选择更小的照片。');
  } finally {
    loaded.cleanup();
  }
}
