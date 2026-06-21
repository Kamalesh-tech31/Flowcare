import { supabase } from '../config/supabase';

export const getAll = async () => {
  const { data, error } = await supabase.from('doctors').select('*');
  if (error) throw error;
  return data;
};

export const create = async (doctorData: any) => {
  const { data, error } = await supabase.from('doctors').insert([doctorData]).select();
  if (error) throw error;
  return data;
};
