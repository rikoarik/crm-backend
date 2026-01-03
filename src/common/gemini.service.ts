import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { GoogleGenerativeAI } from '@google/generative-ai';

export interface ProposalGenerationInput {
  businessName: string;
  city: string;
  category: string;
  address?: string;
  phone?: string;
  notes?: string;
  templateContent?: string;
}

@Injectable()
export class GeminiService {
  private readonly logger = new Logger(GeminiService.name);
  private genAI: GoogleGenerativeAI | null = null;
  private readonly maxRetries = 3;
  private readonly retryDelay = 1000; // 1 second

  constructor(private configService: ConfigService) {
    const apiKey = this.configService.get<string>('GEMINI_API_KEY');
    if (apiKey) {
      this.genAI = new GoogleGenerativeAI(apiKey);
      this.logger.log('Gemini API initialized');
    } else {
      this.logger.warn('GEMINI_API_KEY not found in environment variables');
    }
  }

  private async retryRequest<T>(
    operation: () => Promise<T>,
    attempt: number = 1,
  ): Promise<T> {
    try {
      return await operation();
    } catch (error: any) {
      if (attempt < this.maxRetries) {
        const isRateLimit =
          error?.message?.includes('429') ||
          error?.status === 429 ||
          error?.message?.toLowerCase().includes('rate limit');
        
        if (isRateLimit) {
          const delay = this.retryDelay * Math.pow(2, attempt - 1); // Exponential backoff
          this.logger.warn(
            `Rate limit hit, retrying in ${delay}ms (attempt ${attempt + 1}/${this.maxRetries})`,
          );
          await new Promise((resolve) => setTimeout(resolve, delay));
        } else {
          this.logger.warn(
            `Request failed, retrying in ${this.retryDelay}ms (attempt ${attempt + 1}/${this.maxRetries})`,
          );
          await new Promise((resolve) => setTimeout(resolve, this.retryDelay));
        }
        return this.retryRequest(operation, attempt + 1);
      }
      throw error;
    }
  }

  async generateProposal(
    input: ProposalGenerationInput,
    templateContent?: string,
  ): Promise<string> {
    if (!this.genAI) {
      throw new Error('Gemini API is not configured. Please set GEMINI_API_KEY.');
    }

    const model = this.genAI.getGenerativeModel({ model: 'gemini-1.5-flash' });

    const baseTemplate = templateContent || this.getDefaultTemplate();

    const prompt = this.buildProposalPrompt(input, baseTemplate);

    return this.retryRequest(async () => {
      try {
        const result = await model.generateContent(prompt);
        const response = await result.response;
        const text = response.text();

        if (!text || text.trim().length === 0) {
          throw new Error('Empty response from Gemini API');
        }

        return text;
      } catch (error: any) {
        this.logger.error(`Gemini API error: ${error.message}`, error.stack);
        throw new Error(`Failed to generate proposal: ${error.message}`);
      }
    });
  }

  async customizeProposal(
    content: string,
    instructions: string,
  ): Promise<string> {
    if (!this.genAI) {
      throw new Error('Gemini API is not configured. Please set GEMINI_API_KEY.');
    }

    const model = this.genAI.getGenerativeModel({ model: 'gemini-1.5-flash' });

    const prompt = `Berikut adalah proposal yang sudah ada:

${content}

Instruksi untuk memodifikasi:
${instructions}

Silakan modifikasi proposal sesuai instruksi di atas. Tetap pertahankan struktur dan format yang baik.`;

    return this.retryRequest(async () => {
      try {
        const result = await model.generateContent(prompt);
        const response = await result.response;
        const text = response.text();

        if (!text || text.trim().length === 0) {
          throw new Error('Empty response from Gemini API');
        }

        return text;
      } catch (error: any) {
        this.logger.error(`Gemini API error: ${error.message}`, error.stack);
        throw new Error(`Failed to customize proposal: ${error.message}`);
      }
    });
  }

  private buildProposalPrompt(
    input: ProposalGenerationInput,
    template: string,
  ): string {
    const businessInfo = `
Informasi Bisnis:
- Nama Bisnis: ${input.businessName}
- Kota: ${input.city}
- Kategori: ${input.category}
${input.address ? `- Alamat: ${input.address}` : ''}
${input.phone ? `- Telepon: ${input.phone}` : ''}
${input.notes ? `- Catatan: ${input.notes}` : ''}
`;

    return `Anda adalah konsultan digital transformation yang profesional. Buatkan proposal digitalisasi bisnis dalam bahasa Indonesia yang profesional dan persuasif.

${businessInfo}

Template dasar proposal:
${template}

Instruksi:
1. Personalisasikan proposal sesuai dengan informasi bisnis di atas
2. Gunakan nama bisnis, kota, dan kategori yang diberikan
3. Jika ada catatan khusus, sertakan dalam proposal
4. Pertahankan struktur template dasar namun sesuaikan konten
5. Gunakan bahasa Indonesia yang profesional namun mudah dipahami
6. Fokus pada manfaat digitalisasi untuk bisnis di ${input.city}
7. Sertakan timeline implementasi 4 minggu
8. Akhiri dengan call-to-action yang jelas

Format output: Markdown dengan struktur yang rapi.`;
  }

  private getDefaultTemplate(): string {
    return `# Proposal Transformasi Digital Bisnis

**Tanggal:** [Tanggal Hari Ini]
**Kepada:** [Nama Bisnis]
**Perihal:** Penawaran Strategis Digitalisasi Bisnis untuk Peningkatan Omzet

---

## 1. Pendahuluan
Bapak/Ibu Pemilik Bisnis yang terhormat,

Di era dimana search engine adalah "halaman muka" baru bagi setiap usaha, ketidakhadiran di dunia digital bukan lagi sekadar kekurangan fitur, melainkan hilangnya potensi pasar.

## 2. Mengapa Digitalisasi Penting?
[Berdasarkan konteks lokasi dan kategori bisnis]

## 3. Solusi Kami
Kami tidak sekadar membuat website. Kami membangun Aset Digital yang bekerja 24/7 untuk Anda.

### Paket Solusi Transformasi:
1. Website Professional & Responsif
2. Optimasi Google Maps (Local SEO)
3. Fitur Spesifik Industri

## 4. Rencana Implementasi (Timeline 4 Minggu)
- Minggu 1: Riset Bisnis & Desain UI/UX
- Minggu 2-3: Development
- Minggu 4: Testing & Peluncuran

## 5. Investasi & Keuntungan
[Keuntungan ROI]

---

**Mari Berdiskusi**
Kami siap membantu Anda. Hubungi kami untuk konsultasi gratis.

Hormat Kami,
Konsultan Transformasi Digital`;
  }
}

