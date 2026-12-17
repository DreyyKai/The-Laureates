"use client";

export const YEARBOOK_BUCKET = "yearbook";
export const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
export const MAX_SELECTABLE_IMAGE_BYTES = 15 * 1024 * 1024;
export const IMAGE_CACHE_NAME = "laureates-yearbook-images-v1";
export const ALLOWED_IMAGE_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
] as const;

export type PhotoKind = "profile" | "first_year" | "final_year";

const MAX_DIMENSIONS: Record<PhotoKind, number> = {
  profile: 720,
  first_year: 1080,
  final_year: 1080,
};

const SKIP_REENCODE_BYTES = 120 * 1024;
const COMPRESSION_QUALITY = 0.82;

function extensionFor(type: string): string {
  if (type === "image/png") return "png";
  if (type === "image/webp") return "webp";
  return "jpg";
}

export function friendlyNetworkError(error: unknown, fallback: string): string {
  const raw =
    error instanceof Error
      ? error.message
      : typeof error === "object" &&
          error !== null &&
          "message" in error &&
          typeof (error as { message?: unknown }).message === "string"
        ? (error as { message: string }).message
        : "";

  if (!raw) return fallback;

  const lower = raw.toLowerCase();
  if (
    lower === "failed to fetch" ||
    lower.includes("networkerror") ||
    lower.includes("load failed") ||
    lower.includes("fetch failed")
  ) {
    return "Network connection was interrupted while saving. Please check your internet connection and try again.";
  }

  return raw;
}

export function validateImageFile(file: File): string | null {
  if (
    !ALLOWED_IMAGE_TYPES.includes(
      file.type as (typeof ALLOWED_IMAGE_TYPES)[number]
    )
  ) {
    return "Use a JPEG, PNG, or WebP image.";
  }
  if (file.size > MAX_SELECTABLE_IMAGE_BYTES) {
    return "Choose an image smaller than 15 MB.";
  }
  return null;
}

function loadImageBitmapSource(
  file: File
): Promise<{ width: number; height: number; draw: (ctx: CanvasRenderingContext2D, w: number, h: number) => void; release: () => void }> {
  if (typeof createImageBitmap === "function") {
    return createImageBitmap(file).then((bitmap) => ({
      width: bitmap.width,
      height: bitmap.height,
      draw: (ctx, w, h) => ctx.drawImage(bitmap, 0, 0, w, h),
      release: () => bitmap.close(),
    }));
  }

  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      resolve({
        width: img.naturalWidth || img.width,
        height: img.naturalHeight || img.height,
        draw: (ctx, w, h) => ctx.drawImage(img, 0, 0, w, h),
        release: () => URL.revokeObjectURL(url),
      });
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("Unable to read that image file."));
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

/**
 * Resizes and compresses photos in the browser before upload so mobile uploads
 * stay fast/reliable (~60–160 KB) and Supabase egress remains minimal.
 */
export async function compressImageForUpload(
  file: File,
  kind: PhotoKind
): Promise<File> {
  if (typeof document === "undefined") return file;

  const maxDimension = MAX_DIMENSIONS[kind];
  let source: Awaited<ReturnType<typeof loadImageBitmapSource>> | null = null;

  try {
    source = await loadImageBitmapSource(file);
    const { width, height } = source;
    if (!width || !height) return file;

    const alreadyCompact =
      file.size <= SKIP_REENCODE_BYTES &&
      width <= maxDimension &&
      height <= maxDimension &&
      (file.type === "image/jpeg" || file.type === "image/webp");

    if (alreadyCompact) return file;

    const scale = Math.min(1, maxDimension / Math.max(width, height));
    const targetWidth = Math.max(1, Math.round(width * scale));
    const targetHeight = Math.max(1, Math.round(height * scale));

    const canvas = document.createElement("canvas");
    canvas.width = targetWidth;
    canvas.height = targetHeight;

    const ctx = canvas.getContext("2d");
    if (!ctx) return file;

    ctx.fillStyle = "#FFFFFF";
    ctx.fillRect(0, 0, targetWidth, targetHeight);
    source.draw(ctx, targetWidth, targetHeight);

    let blob = await canvasToBlob(canvas, "image/webp", COMPRESSION_QUALITY);
    if (!blob || blob.type !== "image/webp") {
      blob = await canvasToBlob(canvas, "image/jpeg", COMPRESSION_QUALITY);
    }

    if (!blob) return file;

    // Keep the smaller file when dimensions did not change and input was already JPEG/WebP.
    if (
      scale === 1 &&
      blob.size >= file.size &&
      (file.type === "image/jpeg" || file.type === "image/webp")
    ) {
      return file;
    }

    const baseName = file.name.replace(/\.[^.]+$/, "") || kind;
    const ext = extensionFor(blob.type);
    return new File([blob], `${baseName}.${ext}`, {
      type: blob.type,
      lastModified: Date.now(),
    });
  } catch {
    return file;
  } finally {
    source?.release();
  }
}

export function getImageUrl(path?: string | null): string | undefined {
  if (!path) return undefined;
  return `/api/yearbook-image/${path}`;
}

export function getImageUrls(
  paths: (string | null | undefined)[]
): Record<string, string> {
  const urls: Record<string, string> = {};
  for (const path of paths) {
    if (path) {
      urls[path] = `/api/yearbook-image/${path}`;
    }
  }
  return urls;
}

export async function getSignedUrl(
  path?: string | null
): Promise<string | undefined> {
  return getImageUrl(path);
}

export async function getSignedUrls(
  paths: (string | null | undefined)[]
): Promise<Record<string, string>> {
  return getImageUrls(paths);
}

export async function uploadImage(
  _memberId: string,
  kind: PhotoKind,
  file: File
): Promise<string> {
  const validationError = validateImageFile(file);
  if (validationError) throw new Error(validationError);

  const prepared = await compressImageForUpload(file, kind);
  if (prepared.size > MAX_IMAGE_BYTES) {
    throw new Error("Images must be 5 MB or smaller after compression.");
  }

  const formData = new FormData();
  formData.append("kind", kind);
  formData.append("file", prepared);

  let response: Response;
  try {
    response = await fetch("/api/yearbook/upload", {
      method: "POST",
      body: formData,
    });
  } catch (error) {
    throw new Error(
      friendlyNetworkError(
        error,
        "Network connection was interrupted while uploading. Please try again."
      )
    );
  }

  const payload = (await response.json().catch(() => null)) as {
    path?: string;
    error?: string;
  } | null;

  if (!response.ok || !payload?.path) {
    throw new Error(
      payload?.error ?? "Unable to upload that photo. Please try again."
    );
  }

  return payload.path;
}

export async function removeImage(path?: string | null): Promise<void> {
  if (!path) return;
  try {
    await fetch("/api/yearbook/upload", {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ path }),
    });
  } catch {
    // Cleanup failures should not mask the primary save result or throw on rollback.
  }
}
