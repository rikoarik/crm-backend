import { Controller, Get, Param, Post, UseGuards } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiSecurity, ApiParam } from '@nestjs/swagger';
import { ProvincesService } from './provinces.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles, Role } from '../auth/decorators/roles.decorator';

@ApiTags('provinces')
@Controller('provinces')
@UseGuards(JwtAuthGuard, RolesGuard)
@ApiSecurity('JWT-auth')
export class ProvincesController {
  constructor(private readonly provincesService: ProvincesService) {}

  @Get()
  @ApiOperation({ summary: 'Get all provinces' })
  @ApiResponse({ status: 200, description: 'List of provinces' })
  getAllProvinces() {
    return this.provincesService.getAllProvinces();
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get province by ID' })
  @ApiParam({ name: 'id', description: 'Province ID' })
  @ApiResponse({ status: 200, description: 'Province information' })
  @ApiResponse({ status: 404, description: 'Province not found' })
  getProvinceById(@Param('id') id: string) {
    return this.provincesService.getProvinceById(id);
  }

  @Post('seed')
  @Roles(Role.SuperAdmin)
  @ApiOperation({ summary: 'Seed 34 Indonesian provinces (Superadmin only)' })
  @ApiResponse({ status: 201, description: 'Provinces seeded successfully' })
  @ApiResponse({ status: 403, description: 'Forbidden - Superadmin only' })
  seedProvinces() {
    return this.provincesService.seedProvinces();
  }
}

