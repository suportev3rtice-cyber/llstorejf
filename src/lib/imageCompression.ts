export interface CompressedImageResult {
  blob: Blob;
  extension: string;
  contentType: string;
}

const MAX_DIMENSION = 1600;
const QUALITY = 0.85;

function loadImageElement(file: File): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const objectUrl = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(objectUrl);
      resolve(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error(`Não foi possível ler a imagem "${file.name}".`));
    };
    img.src = objectUrl;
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

export async function compressImageForUpload(
  file: File
): Promise<CompressedImageResult> {
  if (!file.type.startsWith("image/")) {
    throw new Error(`O arquivo "${file.name}" não é uma imagem válida.`);
  }

  const img = await loadImageElement(file);
  let targetWidth = img.naturalWidth || img.width;
  let targetHeight = img.naturalHeight || img.height;

  if (targetWidth > MAX_DIMENSION || targetHeight > MAX_DIMENSION) {
    if (targetWidth >= targetHeight) {
      targetHeight = Math.round((targetHeight * MAX_DIMENSION) / targetWidth);
      targetWidth = MAX_DIMENSION;
    } else {
      targetWidth = Math.round((targetWidth * MAX_DIMENSION) / targetHeight);
      targetHeight = MAX_DIMENSION;
    }
  }

  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, targetWidth);
  canvas.height = Math.max(1, targetHeight);

  const ctx = canvas.getContext("2d");
  if (!ctx) {
    return {
      blob: file,
      extension: file.name.split(".").pop()?.toLowerCase() || "jpg",
      contentType: file.type || "image/jpeg",
    };
  }

  ctx.drawImage(img, 0, 0, canvas.width, canvas.height);

  // Prefer WebP for smaller files; fall back to JPEG if unsupported
  const webpBlob = await canvasToBlob(canvas, "image/webp", QUALITY);
  if (webpBlob && webpBlob.type === "image/webp") {
    return {
      blob: webpBlob,
      extension: "webp",
      contentType: "image/webp",
    };
  }

  const jpegBlob = await canvasToBlob(canvas, "image/jpeg", QUALITY);
  if (jpegBlob) {
    return {
      blob: jpegBlob,
      extension: "jpg",
      contentType: "image/jpeg",
    };
  }

  return {
    blob: file,
    extension: file.name.split(".").pop()?.toLowerCase() || "jpg",
    contentType: file.type || "image/jpeg",
  };
}
