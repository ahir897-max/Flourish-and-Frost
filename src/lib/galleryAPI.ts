import { supabase, BUCKET, MAX_FILE_BYTES, ALLOWED_TYPES } from "../../utils/supabase/client";
import { projectId, publicAnonKey } from "../../utils/supabase/info";

export interface GalleryPhoto {
  id: string;
  name: string;
  url: string;
  path: string;
  size: number;
  category: string;
  flavour: string;
  cake_size: string;
  price: string;
  uploaded_at: string;
}

export interface UploadProgress {
  fileName: string;
  progress: number;
  status: "uploading" | "done" | "error";
  error?: string;
}

export function validateFile(file: File): string | null {
  if (!ALLOWED_TYPES.includes(file.type)) {
    return `"${file.name}" is not supported. Use JPG, PNG, or WEBP.`;
  }
  if (file.size > MAX_FILE_BYTES) {
    return `"${file.name}" is ${(file.size / 1024 / 1024).toFixed(1)} MB — max allowed is 20 MB.`;
  }
  return null;
}

function publicUrl(path: string): string {
  return `https://${projectId}.supabase.co/storage/v1/object/public/${BUCKET}/${path}`;
}

const galleryAdminUrl = `https://${projectId}.supabase.co/functions/v1/make-server-6aa5e583/admin/gallery`;

// Metadata is stored as a JSON sidecar file alongside the image.
// e.g. image: "abc123.jpg" → sidecar: "abc123.jpg.meta.json"
// This lets us persist name/category/price/etc. without a DB table.

function metaPath(imagePath: string): string {
  return `${imagePath}.meta.json`;
}

async function readMeta(imagePath: string): Promise<Partial<GalleryPhoto>> {
  try {
    const { data, error } = await supabase.storage
      .from(BUCKET)
      .download(metaPath(imagePath));
    if (error || !data) return {};
    const text = await data.text();
    return JSON.parse(text);
  } catch {
    return {};
  }
}

export async function fetchPhotos(): Promise<GalleryPhoto[]> {
  const { data, error } = await supabase.storage.from(BUCKET).list("", {
    limit: 1000,
    sortBy: { column: "created_at", order: "desc" },
  });

  if (error || !data) {
    console.error("Storage listing failed:", error?.message);
    return [];
  }

  // Only image files (exclude .meta.json sidecars)
  const imageFiles = data.filter(
    (f) => f.name && !f.name.endsWith(".meta.json") && !f.name.startsWith(".")
  );

  // Load metadata for each image in parallel
  const photos: GalleryPhoto[] = await Promise.all(
    imageFiles.map(async (f) => {
      const meta = await readMeta(f.name);
      return {
        id: meta.id ?? f.id ?? f.name,
        name: meta.name ?? f.name.replace(/\.[^.]+$/, ""),
        url: publicUrl(f.name),
        path: f.name,
        size: f.metadata?.size ?? 0,
        category: meta.category ?? "regular",
        flavour: meta.flavour ?? "",
        cake_size: meta.cake_size ?? "",
        price: meta.price ?? "",
        uploaded_at: meta.uploaded_at ?? f.created_at ?? new Date().toISOString(),
      };
    })
  );

  // Sort newest first
  return photos.sort(
    (a, b) => new Date(b.uploaded_at).getTime() - new Date(a.uploaded_at).getTime()
  );
}

export async function uploadPhoto(
  file: File,
  meta: { name: string; category: string; flavour: string; cake_size: string; price: string },
  onProgress: (pct: number) => void,
): Promise<GalleryPhoto> {
  onProgress(10);
  const session = (await supabase.auth.getSession()).data.session;
  if (!session) throw new Error("Owner authentication required.");

  // XHR for upload-progress tracking
  const photo = await new Promise<GalleryPhoto>((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.upload.onprogress = (e) => {
      if (e.lengthComputable) onProgress(10 + Math.round((e.loaded / e.total) * 70));
    };
    xhr.onload = () => {
      if (xhr.status >= 200 && xhr.status < 300) {
        try {
          resolve(JSON.parse(xhr.responseText).photo as GalleryPhoto);
        } catch {
          reject(new Error("The server returned an invalid upload response."));
        }
      } else {
        try {
          const body = JSON.parse(xhr.responseText);
          reject(new Error(body?.error ?? `Upload failed (${xhr.status})`));
        } catch {
          reject(new Error(`Upload failed (${xhr.status})`));
        }
      }
    };
    xhr.onerror = () => reject(new Error("Network error during upload"));
    xhr.open("POST", galleryAdminUrl);
    xhr.setRequestHeader("apikey", publicAnonKey);
    xhr.setRequestHeader("Authorization", `Bearer ${session.access_token}`);
    const form = new FormData();
    form.append("file", file);
    form.append("meta", JSON.stringify(meta));
    xhr.send(form);
  });

  onProgress(100);
  return photo;
}

export async function updatePhoto(id: string, updates: Partial<GalleryPhoto>): Promise<GalleryPhoto> {
  const path = updates.path;
  if (!path) throw new Error("Photo path required for update.");
  const session = (await supabase.auth.getSession()).data.session;
  if (!session) throw new Error("Owner authentication required.");
  const response = await fetch(`${galleryAdminUrl}/${encodeURIComponent(id)}`, {
    method: "PATCH",
    headers: {
      "Content-Type": "application/json",
      apikey: publicAnonKey,
      Authorization: `Bearer ${session.access_token}`,
    },
    body: JSON.stringify({ ...updates, id, path }),
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.error || "Photo update failed.");
  return data.photo as GalleryPhoto;
}

export async function deletePhoto(id: string, path: string): Promise<void> {
  const session = (await supabase.auth.getSession()).data.session;
  if (!session) throw new Error("Owner authentication required.");
  const response = await fetch(`${galleryAdminUrl}/delete`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      apikey: publicAnonKey,
      Authorization: `Bearer ${session.access_token}`,
    },
    body: JSON.stringify({ id, path }),
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.error || "Photo deletion failed.");
}
