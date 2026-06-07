import { createClient } from '@supabase/supabase-js';
import { Database } from '@/types/database.types';
import { appStorage } from '@/lib/storage';

const SUPABASE_URL = process.env.EXPO_PUBLIC_SUPABASE_URL?.trim() ?? '';
const SUPABASE_ANON_KEY = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY?.trim() ?? '';
const hasSupabaseConfig = Boolean(SUPABASE_URL && SUPABASE_ANON_KEY);
const placeholderSupabaseUrl = 'https://placeholder.supabase.co';
const placeholderSupabaseAnonKey = 'placeholder-anon-key';

export const assertSupabasePublicConfig = () => {
  if (!hasSupabaseConfig) {
    throw new Error('Supabase is not configured. Set EXPO_PUBLIC_SUPABASE_URL and EXPO_PUBLIC_SUPABASE_ANON_KEY in the frontend environment.');
  }
};

export const supabase = createClient<Database>(
  hasSupabaseConfig ? SUPABASE_URL : placeholderSupabaseUrl,
  hasSupabaseConfig ? SUPABASE_ANON_KEY : placeholderSupabaseAnonKey,
  {
    auth: {
      storage: appStorage,
      autoRefreshToken: true,
      persistSession: true,
      detectSessionInUrl: false,
    },
  }
);

export const getPublicUrl = (bucket: string, path: string) =>
  supabase.storage.from(bucket).getPublicUrl(path).data.publicUrl;

export const uploadMedia = async (
  bucket: string,
  path: string,
  file: Blob,
  contentType: string,
) => {
  assertSupabasePublicConfig();

  const { data, error } = await supabase.storage
    .from(bucket)
    .upload(path, file, { contentType, upsert: true });
  if (error) throw error;
  return getPublicUrl(bucket, data.path);
};
