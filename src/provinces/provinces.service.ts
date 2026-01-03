import { Injectable, NotFoundException } from '@nestjs/common';
import { SupabaseService } from '../common/supabase.service';
import { PROVINCES_DATA } from './data/provinces.seed';

@Injectable()
export class ProvincesService {
  constructor(private supabaseService: SupabaseService) {}

  private getSupabase() {
    return this.supabaseService.getClient();
  }

  async getAllProvinces() {
    const supabase = this.getSupabase();
    const { data, error } = await supabase
      .from('provinces')
      .select('*')
      .order('code', { ascending: true });

    if (error) {
      throw new Error(`Failed to fetch provinces: ${error.message}`);
    }

    return data || [];
  }

  async getProvinceById(id: string) {
    const supabase = this.getSupabase();
    const { data, error } = await supabase
      .from('provinces')
      .select('*')
      .eq('id', id)
      .single();

    if (error || !data) {
      throw new NotFoundException(`Province with ID ${id} not found`);
    }

    return data;
  }

  async getProvinceByCode(code: string) {
    const supabase = this.getSupabase();
    const { data, error } = await supabase
      .from('provinces')
      .select('*')
      .eq('code', code)
      .single();

    if (error || !data) {
      throw new NotFoundException(`Province with code ${code} not found`);
    }

    return data;
  }

  async seedProvinces() {
    const supabase = this.getSupabase();

    // Check if provinces already exist
    const { data: existing } = await supabase
      .from('provinces')
      .select('code')
      .limit(1);

    if (existing && existing.length > 0) {
      return { message: 'Provinces already seeded', count: existing.length };
    }

    // Map provinces data to include id (using code as id)
    const provincesWithId = PROVINCES_DATA.map(province => ({
      id: province.code,
      code: province.code,
      name: province.name,
    }));

    // Insert all provinces
    const { data, error } = await supabase
      .from('provinces')
      .insert(provincesWithId)
      .select();

    if (error) {
      throw new Error(`Failed to seed provinces: ${error.message}`);
    }

    return {
      message: 'Provinces seeded successfully',
      count: data?.length || 0,
    };
  }
}

