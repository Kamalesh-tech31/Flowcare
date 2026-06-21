import { supabase } from '../config/supabase';

export const getAll = async () => {
  const { data, error } = await supabase.from('patients').select('*');
  if (error) throw error;
  return data;
};

export const create = async (patientData: any) => {
  const { data, error } = await supabase.from('patients').insert([patientData]).select();
  if (error) throw error;
  return data;
};
