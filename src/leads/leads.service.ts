import { Injectable, NotFoundException } from '@nestjs/common';
import { SupabaseService } from '../common/supabase.service';
import { CreateLeadDto } from './dto/create-lead.dto';
import { UpdateLeadDto } from './dto/update-lead.dto';
import { QueryLeadsDto } from './dto/query-leads.dto';
import { LeadStatus } from './dto/create-lead.dto';

@Injectable()
export class LeadsService {
  constructor(private supabaseService: SupabaseService) {}

  private getSupabase() {
    return this.supabaseService.getClient();
  }

  async findAll(query: QueryLeadsDto, user?: { role: string; provinceId?: string }) {
    const supabase = this.getSupabase();
    let queryBuilder = supabase.from('leads').select('*', { count: 'exact' });

    // Filter by province if user is admin (not superadmin)
    if (user && user.role === 'admin' && user.provinceId) {
      queryBuilder = queryBuilder.eq('province_id', user.provinceId);
    }
    // Superadmin can see all leads (no province filter)

    // Apply filters
    if (query.city && query.city !== 'All') {
      queryBuilder = queryBuilder.eq('city', query.city);
    }

    if (query.category && query.category !== 'All') {
      queryBuilder = queryBuilder.eq('category', query.category);
    }

    if (query.status && query.status.length > 0) {
      queryBuilder = queryBuilder.in('status', query.status);
    }

    if (query.search) {
      queryBuilder = queryBuilder.or(
        `name.ilike.%${query.search}%,phone.ilike.%${query.search}%`,
      );
    }

    // Get total count before pagination
    const { count } = await queryBuilder;

    // Apply pagination
    const page = query.page || 1;
    const limit = query.limit || 50;
    const offset = (page - 1) * limit;

    queryBuilder = queryBuilder.range(offset, offset + limit - 1);

    // Order by created_at desc
    queryBuilder = queryBuilder.order('created_at', { ascending: false });

    const { data, error } = await queryBuilder;

    if (error) {
      throw new Error(`Failed to fetch leads: ${error.message}`);
    }

    return {
      data: data || [],
      meta: {
        total: count || 0,
        page,
        limit,
        totalPages: Math.ceil((count || 0) / limit),
      },
    };
  }

  async findOne(id: string) {
    const supabase = this.getSupabase();
    const { data, error } = await supabase
      .from('leads')
      .select('*')
      .eq('id', id)
      .single();

    if (error || !data) {
      throw new NotFoundException(`Lead with ID ${id} not found`);
    }

    return data;
  }

  async create(createLeadDto: CreateLeadDto, user?: { role: string; provinceId?: string }) {
    const supabase = this.getSupabase();
    const leadData: any = {
      ...createLeadDto,
      status: createLeadDto.status || LeadStatus.New,
    };

    // Auto-assign province_id from user if admin
    if (user && user.role === 'admin' && user.provinceId) {
      leadData.province_id = user.provinceId;
    }
    // If superadmin creates lead, province_id should be provided in DTO or null

    const { data, error } = await supabase
      .from('leads')
      .insert([leadData])
      .select()
      .single();

    if (error) {
      throw new Error(`Failed to create lead: ${error.message}`);
    }

    return data;
  }

  async update(id: string, updateLeadDto: UpdateLeadDto) {
    const supabase = this.getSupabase();

    // Check if lead exists
    await this.findOne(id);

    const { data, error } = await supabase
      .from('leads')
      .update(updateLeadDto)
      .eq('id', id)
      .select()
      .single();

    if (error) {
      throw new Error(`Failed to update lead: ${error.message}`);
    }

    return data;
  }

  async updateStatus(id: string, status: LeadStatus) {
    return this.update(id, { status });
  }

  async remove(id: string) {
    const supabase = this.getSupabase();

    // Check if lead exists
    await this.findOne(id);

    const { error } = await supabase.from('leads').delete().eq('id', id);

    if (error) {
      throw new Error(`Failed to delete lead: ${error.message}`);
    }

    return { success: true };
  }

  async getStats(user?: { role: string; provinceId?: string }) {
    const supabase = this.getSupabase();
    let queryBuilder = supabase.from('leads').select('status');

    // Filter by province if user is admin
    if (user && user.role === 'admin' && user.provinceId) {
      queryBuilder = queryBuilder.eq('province_id', user.provinceId);
    }

    const { data, error } = await queryBuilder;

    if (error) {
      throw new Error(`Failed to fetch stats: ${error.message}`);
    }

    const stats = {
      total: data?.length || 0,
      contacted: data?.filter((l) => l.status === 'Contacted').length || 0,
      interested: data?.filter((l) => l.status === 'Interested').length || 0,
      deal: data?.filter((l) => l.status === 'Deal').length || 0,
    };

    return stats;
  }

  async getCitiesAndCategories(user?: { role: string; provinceId?: string }) {
    const supabase = this.getSupabase();
    let queryBuilder = supabase.from('leads').select('city, category');

    // Filter by province if user is admin
    if (user && user.role === 'admin' && user.provinceId) {
      queryBuilder = queryBuilder.eq('province_id', user.provinceId);
    }

    const { data, error } = await queryBuilder;

    if (error) {
      throw new Error(
        `Failed to fetch cities and categories: ${error.message}`,
      );
    }

    const cities = Array.from(new Set(data?.map((l) => l.city) || [])).sort();
    const categories = Array.from(
      new Set(data?.map((l) => l.category) || []),
    ).sort();

    return { cities, categories };
  }
}

