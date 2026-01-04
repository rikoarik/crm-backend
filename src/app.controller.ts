import { Controller, Get } from '@nestjs/common';

@Controller()
export class AppController {
    @Get()
    getHello(): string {
        return 'CRM Backend API is running! Access /api/docs for documentation.';
    }
}
