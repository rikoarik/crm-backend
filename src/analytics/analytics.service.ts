import { Injectable } from '@nestjs/common';
import { SupabaseService } from '../common/supabase.service';

@Injectable()
export class AnalyticsService {
  constructor(private supabaseService: SupabaseService) {}

  private getSupabase() {
    return this.supabaseService.getClient();
  }

  async getCityDistribution(user?: { role: string; provinceId?: string }) {
    const supabase = this.getSupabase();
    let queryBuilder = supabase.from('leads').select('city');

    // Filter by province if user is admin
    if (user && user.role === 'admin' && user.provinceId) {
      queryBuilder = queryBuilder.eq('province_id', user.provinceId);
    }

    const { data, error } = await queryBuilder;

    if (error) {
      throw new Error(`Failed to fetch city data: ${error.message}`);
    }

    const distribution: Record<string, number> = {};
    data?.forEach((lead) => {
      distribution[lead.city] = (distribution[lead.city] || 0) + 1;
    });

    return Object.entries(distribution).map(([city, count]) => ({
      city,
      count,
    }));
  }

  async getCategoryDistribution(user?: { role: string; provinceId?: string }) {
    const supabase = this.getSupabase();
    let queryBuilder = supabase.from('leads').select('category');

    // Filter by province if user is admin
    if (user && user.role === 'admin' && user.provinceId) {
      queryBuilder = queryBuilder.eq('province_id', user.provinceId);
    }

    const { data, error } = await queryBuilder;

    if (error) {
      throw new Error(`Failed to fetch category data: ${error.message}`);
    }

    const distribution: Record<string, number> = {};
    data?.forEach((lead) => {
      distribution[lead.category] = (distribution[lead.category] || 0) + 1;
    });

    return Object.entries(distribution).map(([category, count]) => ({
      category,
      count,
    }));
  }

  async getStatusDistribution(user?: { role: string; provinceId?: string }) {
    const supabase = this.getSupabase();
    let queryBuilder = supabase.from('leads').select('status');

    // Filter by province if user is admin
    if (user && user.role === 'admin' && user.provinceId) {
      queryBuilder = queryBuilder.eq('province_id', user.provinceId);
    }

    const { data, error } = await queryBuilder;

    if (error) {
      throw new Error(`Failed to fetch status data: ${error.message}`);
    }

    const distribution: Record<string, number> = {};
    data?.forEach((lead) => {
      distribution[lead.status] = (distribution[lead.status] || 0) + 1;
    });

    return Object.entries(distribution).map(([status, count]) => ({
      status,
      count,
    }));
  }

  async getConversionFunnel(user?: { role: string; provinceId?: string }) {
    const supabase = this.getSupabase();
    let queryBuilder = supabase.from('leads').select('status');

    // Filter by province if user is admin
    if (user && user.role === 'admin' && user.provinceId) {
      queryBuilder = queryBuilder.eq('province_id', user.provinceId);
    }

    const { data, error } = await queryBuilder;

    if (error) {
      throw new Error(`Failed to fetch funnel data: ${error.message}`);
    }

    const total = data?.length || 0;
    const contacted = data?.filter((l) => l.status !== 'New').length || 0;
    const interested =
      data?.filter((l) => ['Interested', 'Deal'].includes(l.status)).length ||
      0;
    const deal = data?.filter((l) => l.status === 'Deal').length || 0;

    return {
      new: total,
      contacted,
      interested,
      deal,
      conversionRate: total > 0 ? ((deal / total) * 100).toFixed(2) : '0',
    };
  }

  async getDetailedCategoryAnalytics(user?: { role: string; provinceId?: string }) {
    const supabase = this.getSupabase();
    let queryBuilder = supabase.from('leads').select('category, status, city, created_at');

    // Filter by province if user is admin
    if (user && user.role === 'admin' && user.provinceId) {
      queryBuilder = queryBuilder.eq('province_id', user.provinceId);
    }

    const { data, error } = await queryBuilder;

    if (error) {
      throw new Error(`Failed to fetch category analytics: ${error.message}`);
    }

    // Group by category
    const categoryMap: Record<string, any> = {};
    data?.forEach((lead) => {
      const category = lead.category || 'Unknown';
      if (!categoryMap[category]) {
        categoryMap[category] = {
          category,
          total: 0,
          new: 0,
          contacted: 0,
          interested: 0,
          deal: 0,
          conversionRate: 0,
          topCities: {} as Record<string, number>,
        };
      }
      categoryMap[category].total++;
      const statusLower = (lead.status || '').toLowerCase();
      if (statusLower === 'new') categoryMap[category].new++;
      else if (statusLower === 'contacted') categoryMap[category].contacted++;
      else if (statusLower === 'interested') categoryMap[category].interested++;
      else if (statusLower === 'deal') categoryMap[category].deal++;
      
      // Track top cities
      if (lead.city) {
        categoryMap[category].topCities[lead.city] = (categoryMap[category].topCities[lead.city] || 0) + 1;
      }
    });

    // Calculate conversion rates and format
    const result = Object.values(categoryMap).map((cat: any) => {
      const conversionRate = cat.total > 0 ? ((cat.deal / cat.total) * 100).toFixed(2) : '0';
      const topCities = Object.entries(cat.topCities)
        .sort(([, a]: any, [, b]: any) => b - a)
        .slice(0, 5)
        .map(([city, count]) => ({ city, count }));
      
      return {
        ...cat,
        conversionRate: parseFloat(conversionRate),
        topCities,
      };
    });

    return result;
  }

  async getTrends(startDate?: string, endDate?: string, category?: string, user?: { role: string; provinceId?: string }) {
    const supabase = this.getSupabase();
    let queryBuilder = supabase.from('leads').select('created_at, status, category');

    // Filter by province if user is admin
    if (user && user.role === 'admin' && user.provinceId) {
      queryBuilder = queryBuilder.eq('province_id', user.provinceId);
    }

    // Filter by date range
    if (startDate) {
      queryBuilder = queryBuilder.gte('created_at', startDate);
    }
    if (endDate) {
      queryBuilder = queryBuilder.lte('created_at', endDate);
    }

    // Filter by category
    if (category && category !== 'All') {
      queryBuilder = queryBuilder.eq('category', category);
    }

    const { data, error } = await queryBuilder;

    if (error) {
      throw new Error(`Failed to fetch trends: ${error.message}`);
    }

    // Group by date
    const dateMap: Record<string, { date: string; total: number; deal: number }> = {};
    data?.forEach((lead) => {
      const date = new Date(lead.created_at).toISOString().split('T')[0];
      if (!dateMap[date]) {
        dateMap[date] = { date, total: 0, deal: 0 };
      }
      dateMap[date].total++;
      if (lead.status === 'Deal') {
        dateMap[date].deal++;
      }
    });

    // Sort by date
    return Object.values(dateMap).sort((a, b) => a.date.localeCompare(b.date));
  }

  async getBusinessInsights(user?: { role: string; provinceId?: string }) {
    const supabase = this.getSupabase();
    let queryBuilder = supabase.from('leads').select('category, status, created_at, updated_at');

    // Filter by province if user is admin
    if (user && user.role === 'admin' && user.provinceId) {
      queryBuilder = queryBuilder.eq('province_id', user.provinceId);
    }

    const { data, error } = await queryBuilder;

    if (error) {
      throw new Error(`Failed to fetch business insights: ${error.message}`);
    }

    // Group categories into business types
    const businessTypeMap: Record<string, string> = {
      'Website Development': 'Website Development',
      'Web Development': 'Website Development',
      'SEO': 'SEO',
      'Local SEO': 'SEO',
      'E-commerce': 'E-commerce',
      'Online Store': 'E-commerce',
      'Digital Marketing': 'Digital Marketing',
    };

    const insights: Record<string, any> = {};
    data?.forEach((lead) => {
      const category = lead.category || 'Other';
      const businessType = businessTypeMap[category] || 'Other';
      
      if (!insights[businessType]) {
        insights[businessType] = {
          type: businessType,
          total: 0,
          new: 0,
          contacted: 0,
          interested: 0,
          deal: 0,
          conversionRate: 0,
          avgDaysToConversion: [] as number[],
        };
      }
      
      insights[businessType].total++;
      const status = lead.status?.toLowerCase() || 'new';
      insights[businessType][status] = (insights[businessType][status] || 0) + 1;
      
      // Calculate days to conversion for deals
      if (lead.status === 'Deal' && lead.created_at && lead.updated_at) {
        const created = new Date(lead.created_at);
        const updated = new Date(lead.updated_at);
        const days = Math.floor((updated.getTime() - created.getTime()) / (1000 * 60 * 60 * 24));
        insights[businessType].avgDaysToConversion.push(days);
      }
    });

    // Calculate conversion rates and average days
    return Object.values(insights).map((insight: any) => {
      const conversionRate = insight.total > 0 ? ((insight.deal / insight.total) * 100).toFixed(2) : '0';
      const avgDays = insight.avgDaysToConversion.length > 0
        ? (insight.avgDaysToConversion.reduce((a: number, b: number) => a + b, 0) / insight.avgDaysToConversion.length).toFixed(1)
        : '0';
      
      return {
        ...insight,
        conversionRate: parseFloat(conversionRate),
        avgDaysToConversion: parseFloat(avgDays),
      };
    });
  }
}

