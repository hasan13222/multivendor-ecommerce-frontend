type TImgbbResponse = { data?: { display_url?: string } };

/** Uploads an image to imgbb and returns its public URL. Needs VITE_IMGBB_KEY. */
export const uploadToImgbb = async (file: File): Promise<string> => {
  const key = import.meta.env.VITE_IMGBB_KEY;
  if (!key) {
    throw new Error("Image upload is not configured (VITE_IMGBB_KEY is missing)");
  }
  const form = new FormData();
  form.append("image", file);
  const res = await fetch(`https://api.imgbb.com/1/upload?key=${key}`, {
    method: "POST",
    body: form,
  });
  const json: TImgbbResponse = await res.json().catch(() => ({}));
  const url = json.data?.display_url;
  if (!res.ok || !url) throw new Error("Image upload failed");
  return url;
};
