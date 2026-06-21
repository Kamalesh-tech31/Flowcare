import { supabase } from '../config/supabase';

export const getAll = async () => {
  const { data, error } = await supabase.from('clinics').select('*');
  if (error) throw error;
  return data;
};

export const create = async (clinicData: any) => {
  const { data, error } = await supabase.from('clinics').insert([clinicData]).select();
  if (error) throw error;
  return data;
};
