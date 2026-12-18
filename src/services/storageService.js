import { supabase, isSupabaseConfigured } from '../lib/supabaseClient';

const BUCKET_NAME = 'product-images';

/**
 * Reads a File into a browser Data URL for instant preview and local demo listings.
 */
export function readFileAsDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(new Error(`Failed to read ${file.name}`));
    reader.readAsDataURL(file);
  });
}

export const storageService = {
  async uploadProductImages(files, userId = 'demo') {
    if (!files || files.length === 0) return [];

    if (!isSupabaseConfigured) {
      const dataUrls = await Promise.all(files.map(readFileAsDataUrl));
      return dataUrls;
    }

    const uploadedUrls = [];
    for (const file of files) {
      const ext = (file.name.includes('.') ? file.name.split('.').pop() : 'png').toLowerCase();
      const filePath = `${userId}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
      const { error } = await supabase.storage
        .from(BUCKET_NAME)
        .upload(filePath, file, { cacheControl: '3600', upsert: false });
      if (error) throw error;

      const { data } = supabase.storage.from(BUCKET_NAME).getPublicUrl(filePath);
      uploadedUrls.push(data.publicUrl);
    }
    return uploadedUrls;
  },
};
