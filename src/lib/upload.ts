import { supabase } from "@/integrations/supabase/client";

const TEN_YEARS = 60 * 60 * 24 * 365 * 10;

/** Uploads an image to the private media bucket and returns a long-lived URL usable anywhere (site and e-mails). */
export async function uploadImage(folder: string, file: File): Promise<string> {
  if (!file.type.startsWith("image/")) throw new Error("Choisissez une image (JPG, PNG, WEBP).");
  if (file.size > 5 * 1024 * 1024) throw new Error("Image trop lourde (5 Mo maximum).");
  const ext = (file.name.split(".").pop() || "jpg").toLowerCase().replace(/[^a-z0-9]/g, "");
  const path = `${folder}/${crypto.randomUUID()}.${ext}`;
  const { error } = await supabase.storage.from("media").upload(path, file, { contentType: file.type, upsert: false });
  if (error) throw new Error("Envoi de l'image impossible. Réessayez.");
  const { data, error: e2 } = await supabase.storage.from("media").createSignedUrl(path, TEN_YEARS);
  if (e2 || !data) throw new Error("Image envoyée mais lien indisponible.");
  return data.signedUrl;
}

/** Uploads a video from the device gallery to the media bucket and returns a long-lived URL. */
export async function uploadVideo(folder: string, file: File): Promise<string> {
  if (!file.type.startsWith("video/")) throw new Error("Choisissez une vidéo (MP4, MOV, WEBM).");
  if (file.size > 50 * 1024 * 1024) throw new Error("Vidéo trop lourde (50 Mo maximum).");
  const ext = (file.name.split(".").pop() || "mp4").toLowerCase().replace(/[^a-z0-9]/g, "");
  const path = `${folder}/${crypto.randomUUID()}.${ext}`;
  const { error } = await supabase.storage.from("media").upload(path, file, { contentType: file.type, upsert: false });
  if (error) throw new Error("Envoi de la vidéo impossible. Réessayez.");
  const { data, error: e2 } = await supabase.storage.from("media").createSignedUrl(path, TEN_YEARS);
  if (e2 || !data) throw new Error("Vidéo envoyée mais lien indisponible.");
  return data.signedUrl;
}

export function isDirectVideo(url: string): boolean {
  return /\.(mp4|mov|webm|m4v|ogg)(\?|#|$)/i.test(url);
}

/** Uploads a private profile photo and returns its storage path (never a long-lived link). */
export async function uploadAvatar(userId: string, file: File): Promise<string> {
  if (!file.type.startsWith("image/")) throw new Error("Choisissez une image (JPG, PNG, WEBP).");
  if (file.size > 5 * 1024 * 1024) throw new Error("Image trop lourde (5 Mo maximum).");
  const ext = (file.name.split(".").pop() || "jpg").toLowerCase().replace(/[^a-z0-9]/g, "");
  const path = `avatars/${userId}/${crypto.randomUUID()}.${ext}`;
  const { error } = await supabase.storage.from("media").upload(path, file, { contentType: file.type, upsert: false });
  if (error) throw new Error("Envoi de l'image impossible. Réessayez.");
  return path;
}

/** Path of a profile photo stored in media, from a stored path or a legacy signed link. */
export function avatarPath(value: string | null | undefined): string | null {
  if (!value) return null;
  if (!/^https?:/i.test(value)) return value;
  const m = value.match(/\/object\/sign\/media\/([^?]+)/);
  return m?.[1] ? decodeURIComponent(m[1]) : null;
}

/** Short-lived (1 hour) link to display a profile photo. */
export async function avatarDisplayUrl(value: string | null | undefined): Promise<string | null> {
  const path = avatarPath(value);
  if (!path) return null;
  const { data } = await supabase.storage.from("media").createSignedUrl(path, 3600);
  return data?.signedUrl ?? null;
}
