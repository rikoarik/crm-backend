import {
  Injectable,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { SupabaseService } from '../common/supabase.service';
import { GeminiService } from '../common/gemini.service';
import { CreateProposalDto, GenerateProposalDto } from './dto/create-proposal.dto';
import { UpdateProposalDto } from './dto/update-proposal.dto';
import { CreateTemplateDto, UpdateTemplateDto } from './dto/create-template.dto';

@Injectable()
export class ProposalsService {
  constructor(
    private supabaseService: SupabaseService,
    private geminiService: GeminiService,
  ) {}

  private getSupabase() {
    return this.supabaseService.getClient();
  }

  async generateProposal(
    generateDto: GenerateProposalDto,
    userId: string,
  ): Promise<any> {
    const supabase = this.getSupabase();

    // Get lead data
    const { data: lead, error: leadError } = await supabase
      .from('leads')
      .select('*')
      .eq('id', generateDto.leadId)
      .single();

    if (leadError || !lead) {
      throw new NotFoundException(`Lead with ID ${generateDto.leadId} not found`);
    }

    // Get template if specified
    let templateContent: string | undefined;
    if (generateDto.templateId) {
      const { data: template, error: templateError } = await supabase
        .from('proposal_templates')
        .select('content')
        .eq('id', generateDto.templateId)
        .single();

      if (templateError || !template) {
        throw new NotFoundException(
          `Template with ID ${generateDto.templateId} not found`,
        );
      }
      templateContent = template.content;
    } else {
      // Get default template or category-specific template
      const { data: defaultTemplate } = await supabase
        .from('proposal_templates')
        .select('content')
        .or(`is_default.eq.true,category.eq.${lead.category}`)
        .order('is_default', { ascending: false })
        .limit(1)
        .single();

      if (defaultTemplate) {
        templateContent = defaultTemplate.content;
      }
    }

    // Generate proposal using Gemini
    try {
      const generatedContent = await this.geminiService.generateProposal(
        {
          businessName: lead.name,
          city: lead.city || '',
          category: lead.category || '',
          address: lead.address || '',
          phone: lead.phone || '',
          notes: lead.rating || '',
        },
        templateContent,
      );

      // Create proposal in database
      const proposalData = {
        lead_id: lead.id,
        title: `Proposal Digitalisasi - ${lead.name}`,
        content: generatedContent,
        template_id: generateDto.templateId || null,
        generated_by: userId,
        status: 'draft',
      };

      const { data: proposal, error: insertError } = await supabase
        .from('proposals')
        .insert([proposalData])
        .select()
        .single();

      if (insertError) {
        throw new Error(`Failed to save proposal: ${insertError.message}`);
      }

      return proposal;
    } catch (error: any) {
      throw new BadRequestException(
        `Failed to generate proposal: ${error.message}`,
      );
    }
  }

  async findAll(leadId?: string, user?: { role: string; provinceId?: string }) {
    const supabase = this.getSupabase();
    let queryBuilder = supabase
      .from('proposals')
      .select(`
        *,
        leads (
          id,
          name,
          city,
          category,
          province_id
        ),
        proposal_templates (
          id,
          name
        )
      `);

    if (leadId) {
      queryBuilder = queryBuilder.eq('lead_id', leadId);
    }

    // Filter by province if user is admin
    if (user && user.role === 'admin' && user.provinceId && !leadId) {
      queryBuilder = queryBuilder.eq('leads.province_id', user.provinceId);
    }

    queryBuilder = queryBuilder.order('created_at', { ascending: false });

    const { data, error } = await queryBuilder;

    if (error) {
      throw new Error(`Failed to fetch proposals: ${error.message}`);
    }

    return data || [];
  }

  async findOne(id: string) {
    const supabase = this.getSupabase();
    const { data, error } = await supabase
      .from('proposals')
      .select(`
        *,
        leads (
          id,
          name,
          city,
          category,
          address,
          phone,
          rating,
          province_id
        ),
        proposal_templates (
          id,
          name,
          content
        )
      `)
      .eq('id', id)
      .single();

    if (error || !data) {
      throw new NotFoundException(`Proposal with ID ${id} not found`);
    }

    return data;
  }

  async update(id: string, updateDto: UpdateProposalDto) {
    const supabase = this.getSupabase();

    // Check if proposal exists
    await this.findOne(id);

    const updateData: any = {
      ...updateDto,
      updated_at: new Date().toISOString(),
    };

    const { data, error } = await supabase
      .from('proposals')
      .update(updateData)
      .eq('id', id)
      .select()
      .single();

    if (error) {
      throw new Error(`Failed to update proposal: ${error.message}`);
    }

    return data;
  }

  async remove(id: string) {
    const supabase = this.getSupabase();

    // Check if proposal exists
    await this.findOne(id);

    const { error } = await supabase.from('proposals').delete().eq('id', id);

    if (error) {
      throw new Error(`Failed to delete proposal: ${error.message}`);
    }

    return { success: true };
  }

  // Template methods
  async getTemplates(category?: string) {
    const supabase = this.getSupabase();
    let queryBuilder = supabase
      .from('proposal_templates')
      .select('*')
      .order('is_default', { ascending: false })
      .order('created_at', { ascending: false });

    if (category) {
      queryBuilder = queryBuilder.or(`category.eq.${category},is_default.eq.true`);
    }

    const { data, error } = await queryBuilder;

    if (error) {
      throw new Error(`Failed to fetch templates: ${error.message}`);
    }

    return data || [];
  }

  async getTemplate(id: string) {
    const supabase = this.getSupabase();
    const { data, error } = await supabase
      .from('proposal_templates')
      .select('*')
      .eq('id', id)
      .single();

    if (error || !data) {
      throw new NotFoundException(`Template with ID ${id} not found`);
    }

    return data;
  }

  async createTemplate(createDto: CreateTemplateDto, userId: string) {
    const supabase = this.getSupabase();

    // If setting as default, unset other defaults
    if (createDto.isDefault) {
      await supabase
        .from('proposal_templates')
        .update({ is_default: false })
        .neq('id', '00000000-0000-0000-0000-000000000000'); // Update all
    }

    const templateData = {
      ...createDto,
      created_by: userId,
    };

    const { data, error } = await supabase
      .from('proposal_templates')
      .insert([templateData])
      .select()
      .single();

    if (error) {
      throw new Error(`Failed to create template: ${error.message}`);
    }

    return data;
  }

  async updateTemplate(id: string, updateDto: UpdateTemplateDto) {
    const supabase = this.getSupabase();

    // Check if template exists
    await this.getTemplate(id);

    // If setting as default, unset other defaults
    if (updateDto.isDefault) {
      await supabase
        .from('proposal_templates')
        .update({ is_default: false })
        .neq('id', id);
    }

    const updateData: any = {
      ...updateDto,
      updated_at: new Date().toISOString(),
    };

    const { data, error } = await supabase
      .from('proposal_templates')
      .update(updateData)
      .eq('id', id)
      .select()
      .single();

    if (error) {
      throw new Error(`Failed to update template: ${error.message}`);
    }

    return data;
  }

  async deleteTemplate(id: string) {
    const supabase = this.getSupabase();

    // Check if template exists
    await this.getTemplate(id);

    const { error } = await supabase
      .from('proposal_templates')
      .delete()
      .eq('id', id);

    if (error) {
      throw new Error(`Failed to delete template: ${error.message}`);
    }

    return { success: true };
  }
}

