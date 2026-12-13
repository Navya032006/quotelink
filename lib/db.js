import { createClient } from '@supabase/supabase-js';

export const quotes = () =>
  createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SECRET_KEY).from('quotes');

export const isOwner = key => Boolean(process.env.APP_KEY) && key === process.env.APP_KEY;

export const today = () => new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' });

export function check({ data, error }) {
  if (error) throw new Error(error.message);
  return data;
}
