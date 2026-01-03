import { createClient, SupabaseClient } from '@supabase/supabase-js';
import * as dotenv from 'dotenv';
import * as path from 'path';
import * as fs from 'fs';
import * as csv from 'csv-parse/sync';

// Load environment variables
dotenv.config({ path: path.join(__dirname, '..', '.env') });

interface CSVLead {
  name?: string;
  city?: string;
  category?: string;
  address?: string;
  phone?: string;
  rating?: string;
  website?: string;
  status?: string;
  [key: string]: any;
}

async function importLeads() {
  try {
    console.log('📥 Starting leads import...\n');

    // Get configuration
    const supabaseUrl = process.env.SUPABASE_URL;
    const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

    if (!supabaseUrl || !supabaseServiceKey) {
      console.error('❌ Missing required environment variables!');
      process.exit(1);
    }

    // Create Supabase client
    const supabase: SupabaseClient = createClient(supabaseUrl, supabaseServiceKey, {
      auth: {
        autoRefreshToken: false,
        persistSession: false,
      },
    });

    // Read CSV file
    const csvFilePath = path.join(__dirname, '..', '..', 'Data_Prospek_Jatim_Final.csv');
    
    if (!fs.existsSync(csvFilePath)) {
      console.error(`❌ CSV file not found: ${csvFilePath}`);
      process.exit(1);
    }

    console.log(`📄 Reading CSV file: ${csvFilePath}`);
    const csvContent = fs.readFileSync(csvFilePath, 'utf-8');

    // Parse CSV
    const records: CSVLead[] = csv.parse(csvContent, {
      columns: true,
      skip_empty_lines: true,
      trim: true,
    });

    console.log(`📊 Found ${records.length} records in CSV\n`);

    // Get Jawa Timur province ID (code: '35')
    const { data: province, error: provinceError } = await supabase
      .from('provinces')
      .select('id')
      .eq('code', '35')
      .single();

    if (provinceError || !province) {
      console.error('❌ Jawa Timur province not found. Please run migrations first.');
      process.exit(1);
    }

    const jatimProvinceId = province.id;
    console.log(`📍 Using province: Jawa Timur (${jatimProvinceId})\n`);

    // Map CSV records to leads format
    const leads = records
      .map((record, index) => {
        // Map CSV columns to lead fields
        const name = record['Nama Bisnis'] || record.name || `Lead ${index + 1}`;
        const city = record['Kota'] || record.city || '';
        const phone = record['Nomor Telepon'] || record.phone || '';
        
        // Use "Rekomendasi Solusi" as category, or "Masalah Utama" if empty
        const category = record['Rekomendasi Solusi'] || record['Masalah Utama'] || record.category || 'Other';
        
        // Combine additional info into rating/notes field
        const notes = [
          record['Masalah Utama'] ? `Masalah: ${record['Masalah Utama']}` : '',
          record['Fitur Unggulan'] ? `Fitur: ${record['Fitur Unggulan']}` : '',
          record['Tech Stack'] ? `Tech: ${record['Tech Stack']}` : '',
          record['Estimasi Timeline'] ? `Timeline: ${record['Estimasi Timeline']}` : '',
        ]
          .filter(Boolean)
          .join(' | ');

        const lead: any = {
          name: name.trim(),
          city: city.trim() || 'Surabaya', // Default to Surabaya if empty
          category: category.trim(),
          address: '', // Not in CSV
          phone: phone.trim() === 'N/A' ? null : phone.trim(),
          rating: notes || null,
          website: null,
          status: 'New',
          province_id: jatimProvinceId,
        };

        // Clean up empty strings and validate required fields
        Object.keys(lead).forEach(key => {
          if (lead[key] === '' || lead[key] === 'N/A') {
            lead[key] = null;
          }
        });

        // Skip if name is missing
        if (!lead.name || lead.name.trim() === '') {
          return null;
        }

        return lead;
      })
      .filter((lead): lead is any => lead !== null); // Remove null entries

    // Insert in batches (Supabase has limits)
    const batchSize = 100;
    let totalInserted = 0;
    let totalErrors = 0;

    console.log(`🔄 Inserting ${leads.length} leads in batches of ${batchSize}...\n`);

    for (let i = 0; i < leads.length; i += batchSize) {
      const batch = leads.slice(i, i + batchSize);
      const batchNum = Math.floor(i / batchSize) + 1;
      const totalBatches = Math.ceil(leads.length / batchSize);

      console.log(`📦 Batch ${batchNum}/${totalBatches} (${batch.length} records)...`);

      const { data, error } = await supabase
        .from('leads')
        .insert(batch)
        .select('id');

      if (error) {
        console.error(`   ❌ Error: ${error.message}`);
        totalErrors += batch.length;
      } else {
        const inserted = data?.length || 0;
        totalInserted += inserted;
        console.log(`   ✅ Inserted ${inserted} leads`);
      }
    }

    console.log('\n✅ Import completed!');
    console.log(`📊 Summary:`);
    console.log(`   - Total records: ${leads.length}`);
    console.log(`   - Successfully inserted: ${totalInserted}`);
    console.log(`   - Errors: ${totalErrors}`);

    // Verify count
    const { count } = await supabase
      .from('leads')
      .select('*', { count: 'exact', head: true });

    console.log(`   - Total leads in database: ${count || 0}`);

    process.exit(0);
  } catch (error: any) {
    console.error('\n❌ Import failed:');
    console.error(error.message);
    process.exit(1);
  }
}

importLeads();

