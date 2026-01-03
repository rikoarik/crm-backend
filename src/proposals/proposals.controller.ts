import {
  Controller,
  Get,
  Post,
  Patch,
  Delete,
  Body,
  Param,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiSecurity } from '@nestjs/swagger';
import { ProposalsService } from './proposals.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { GenerateProposalDto, CreateProposalDto } from './dto/create-proposal.dto';
import { UpdateProposalDto } from './dto/update-proposal.dto';
import { CreateTemplateDto, UpdateTemplateDto } from './dto/create-template.dto';

@ApiTags('proposals')
@Controller('proposals')
@UseGuards(JwtAuthGuard)
@ApiSecurity('JWT-auth')
export class ProposalsController {
  constructor(private readonly proposalsService: ProposalsService) {}

  @Post('generate')
  @ApiOperation({ summary: 'Generate proposal using AI' })
  @ApiResponse({ status: 201, description: 'Proposal generated successfully' })
  async generateProposal(
    @Body() generateDto: GenerateProposalDto,
    @CurrentUser() user: any,
  ) {
    return this.proposalsService.generateProposal(generateDto, user.id);
  }

  @Get()
  @ApiOperation({ summary: 'Get all proposals' })
  @ApiResponse({ status: 200, description: 'List of proposals' })
  async findAll(
    @Query('leadId') leadId: string,
    @CurrentUser() user: any,
  ) {
    return this.proposalsService.findAll(leadId || undefined, user);
  }

  @Get('by-lead/:leadId')
  @ApiOperation({ summary: 'Get proposals by lead ID' })
  @ApiResponse({ status: 200, description: 'List of proposals for lead' })
  async findByLead(@Param('leadId') leadId: string, @CurrentUser() user: any) {
    return this.proposalsService.findAll(leadId, user);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get proposal by ID' })
  @ApiResponse({ status: 200, description: 'Proposal details' })
  async findOne(@Param('id') id: string) {
    return this.proposalsService.findOne(id);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Update proposal' })
  @ApiResponse({ status: 200, description: 'Proposal updated successfully' })
  async update(@Param('id') id: string, @Body() updateDto: UpdateProposalDto) {
    return this.proposalsService.update(id, updateDto);
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Delete proposal' })
  @ApiResponse({ status: 200, description: 'Proposal deleted successfully' })
  async remove(@Param('id') id: string) {
    return this.proposalsService.remove(id);
  }

  // Template endpoints
  @Get('templates/list')
  @ApiOperation({ summary: 'Get all templates' })
  @ApiResponse({ status: 200, description: 'List of templates' })
  async getTemplates() {
    // Support category query parameter
    return this.proposalsService.getTemplates();
  }

  @Get('templates/:id')
  @ApiOperation({ summary: 'Get template by ID' })
  @ApiResponse({ status: 200, description: 'Template details' })
  async getTemplate(@Param('id') id: string) {
    return this.proposalsService.getTemplate(id);
  }

  @Post('templates')
  @ApiOperation({ summary: 'Create template' })
  @ApiResponse({ status: 201, description: 'Template created successfully' })
  async createTemplate(
    @Body() createDto: CreateTemplateDto,
    @CurrentUser() user: any,
  ) {
    return this.proposalsService.createTemplate(createDto, user.id);
  }

  @Patch('templates/:id')
  @ApiOperation({ summary: 'Update template' })
  @ApiResponse({ status: 200, description: 'Template updated successfully' })
  async updateTemplate(
    @Param('id') id: string,
    @Body() updateDto: UpdateTemplateDto,
  ) {
    return this.proposalsService.updateTemplate(id, updateDto);
  }

  @Delete('templates/:id')
  @ApiOperation({ summary: 'Delete template' })
  @ApiResponse({ status: 200, description: 'Template deleted successfully' })
  async deleteTemplate(@Param('id') id: string) {
    return this.proposalsService.deleteTemplate(id);
  }
}

