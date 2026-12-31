import { bytesToBase64, rgbaToThumbHash } from './thumbhash';

export async function preparePhoto(file: File) {
  const bitmap = await createImageBitmap(file);
  try {
    const canvas = document.createElement('canvas');
    const scale = Math.min(1, 1440 / Math.max(bitmap.width, bitmap.height));
    canvas.width = Math.max(1, Math.round(bitmap.width * scale));
    canvas.height = Math.max(1, Math.round(bitmap.height * scale));
    const context = canvas.getContext('2d', { alpha: false });
    if (!context) throw new Error('浏览器无法处理这张照片。');
    context.fillStyle = 'white';
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);

    const thumbScale = Math.min(1, 100 / Math.max(canvas.width, canvas.height));
    const thumbCanvas = document.createElement('canvas');
    thumbCanvas.width = Math.max(1, Math.round(canvas.width * thumbScale));
    thumbCanvas.height = Math.max(1, Math.round(canvas.height * thumbScale));
    const thumbContext = thumbCanvas.getContext('2d', { willReadFrequently: true });
    if (!thumbContext) throw new Error('浏览器无法生成照片占位图。');
    thumbContext.drawImage(canvas, 0, 0, thumbCanvas.width, thumbCanvas.height);
    const thumbPixels = thumbContext.getImageData(0, 0, thumbCanvas.width, thumbCanvas.height).data;
    const thumbhash = bytesToBase64(rgbaToThumbHash(thumbCanvas.width, thumbCanvas.height, thumbPixels));

    for (const quality of [0.82, 0.65, 0.48]) {
      const jpeg = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/jpeg', quality));
      if (jpeg && jpeg.size <= 1_000_000) return { blob: jpeg, thumbhash };
    }
    throw new Error('照片压缩后仍超过 1 MB，请选择更小的照片。');
  } finally {
    bitmap.close();
  }
}
