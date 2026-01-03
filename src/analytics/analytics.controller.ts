import { Controller, Get, Query, UseGuards } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiSecurity, ApiQuery } from '@nestjs/swagger';
import { AnalyticsService } from './analytics.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CurrentUser } from '../auth/decorators/current-user.decorator';

@ApiTags('analytics')
@Controller('analytics')
@UseGuards(JwtAuthGuard)
@ApiSecurity('JWT-auth')
export class AnalyticsController {
  constructor(private readonly analyticsService: AnalyticsService) {}

  @Get('cities')
  @ApiOperation({ summary: 'Get lead distribution by city' })
  @ApiResponse({ status: 200, description: 'City distribution data' })
  getCityDistribution(@CurrentUser() user: any) {
    return this.analyticsService.getCityDistribution(user);
  }

  @Get('categories')
  @ApiOperation({ summary: 'Get lead distribution by category' })
  @ApiResponse({ status: 200, description: 'Category distribution data' })
  getCategoryDistribution(@CurrentUser() user: any) {
    return this.analyticsService.getCategoryDistribution(user);
  }

  @Get('status')
  @ApiOperation({ summary: 'Get lead distribution by status' })
  @ApiResponse({ status: 200, description: 'Status distribution data' })
  getStatusDistribution(@CurrentUser() user: any) {
    return this.analyticsService.getStatusDistribution(user);
  }

  @Get('funnel')
  @ApiOperation({ summary: 'Get conversion funnel data' })
  @ApiResponse({ status: 200, description: 'Conversion funnel data' })
  getConversionFunnel(@CurrentUser() user: any) {
    return this.analyticsService.getConversionFunnel(user);
  }

  @Get('categories/detailed')
  @ApiOperation({ summary: 'Get detailed analytics per category' })
  @ApiResponse({ status: 200, description: 'Detailed category analytics' })
  getDetailedCategoryAnalytics(@CurrentUser() user: any) {
    return this.analyticsService.getDetailedCategoryAnalytics(user);
  }

  @Get('trends')
  @ApiOperation({ summary: 'Get time-series trends data' })
  @ApiQuery({ name: 'startDate', required: false, type: String })
  @ApiQuery({ name: 'endDate', required: false, type: String })
  @ApiQuery({ name: 'category', required: false, type: String })
  @ApiResponse({ status: 200, description: 'Trends data' })
  getTrends(
    @Query('startDate') startDate?: string,
    @Query('endDate') endDate?: string,
    @Query('category') category?: string,
    @CurrentUser() user?: any,
  ) {
    return this.analyticsService.getTrends(startDate, endDate, category, user);
  }

  @Get('business-insights')
  @ApiOperation({ summary: 'Get business insights by business type' })
  @ApiResponse({ status: 200, description: 'Business insights data' })
  getBusinessInsights(@CurrentUser() user: any) {
    return this.analyticsService.getBusinessInsights(user);
  }
}

