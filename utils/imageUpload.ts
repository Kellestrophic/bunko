// utils/imageUpload.ts
import { supabase } from "./supabase";

function getExtFromUri(uri: string) {
  const clean = uri.split("?")[0];
  const parts = clean.split(".");
  return parts.length > 1 ? parts[parts.length - 1].toLowerCase() : "jpg";
}

function getContentType(ext: string) {
  if (ext === "png") return "image/png";
  if (ext === "webp") return "image/webp";
  return "image/jpeg";
}

export async function uploadPageImageToSupabase(params: {
  localUri: string;
  cardId: string;
  collectionId: string;
}) {
  const { localUri, cardId, collectionId } = params;

  // Ensure user is logged in
  const {
    data: { user },
    error: userErr,
  } = await supabase.auth.getUser();

  if (userErr || !user) {
    throw new Error("Not logged in.");
  }

  // Convert local file to blob
  const response = await fetch(localUri);
  const blob = await response.blob();

  const ext = getExtFromUri(localUri);
  const contentType = getContentType(ext);

  const filePath = `${user.id}/${collectionId}/${cardId}.${ext}`;

  const { error: uploadError } = await supabase.storage
    .from("bunko-images")
    .upload(filePath, blob, {
      contentType,
      upsert: true,
    });

  if (uploadError) {
    throw new Error(uploadError.message);
  }

  const { data } = supabase.storage
    .from("bunko-images")
    .getPublicUrl(filePath);

  return data.publicUrl;
}