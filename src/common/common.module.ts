import { Module, Global } from '@nestjs/common';
import { SupabaseService } from './supabase.service';
import { GeminiService } from './gemini.service';

@Global()
@Module({
  providers: [SupabaseService, GeminiService],
  exports: [SupabaseService, GeminiService],
})
export class CommonModule {}

