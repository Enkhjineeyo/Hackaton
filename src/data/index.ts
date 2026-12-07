import type { DataApi } from './api';
import { createDevApi } from './devApi';
import { createSupabaseApi } from './supabaseApi';

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const key = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;

export const api: DataApi = url && key ? createSupabaseApi(url, key) : createDevApi();
export const isDevMode = api.mode === 'dev';
export * from './api';
