import { createClient, SupabaseClient } from '@supabase/supabase-js';
import * as dotenv from 'dotenv';
import * as path from 'path';
import * as bcrypt from 'bcrypt';

// Load environment variables
dotenv.config({ path: path.join(__dirname, '..', '.env') });

async function testCreateUser() {
    try {
        console.log('Testing Create User logic...\n');

        const supabaseUrl = process.env.SUPABASE_URL;
        const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

        if (!supabaseUrl || !supabaseServiceKey) {
            console.error('❌ Missing required environment variables!');
            process.exit(1);
        }

        const supabase: SupabaseClient = createClient(supabaseUrl, supabaseServiceKey, {
            auth: {
                autoRefreshToken: false,
                persistSession: false,
            },
        });

        const userData = {
            username: 'testadmin_direct',
            email: 'testadmin_direct@example.com',
            password: 'password123',
            role: 'admin',
            provinceId: '11'
        };

        console.log('1. Hashing password...');
        const passwordHash = await bcrypt.hash(userData.password, 10);
        console.log('   Hash generated');

        const dbData: any = {
            username: userData.username,
            email: userData.email,
            password_hash: passwordHash,
            role: userData.role,
            is_active: true,
            province_id: userData.provinceId
        };

        console.log('2. Inserting to database...');
        console.log('   Data:', JSON.stringify({ ...dbData, password_hash: '***' }));

        const { data, error } = await supabase
            .from('users')
            .insert([dbData])
            .select()
            .single();

        if (error) {
            console.log(`❌ Insert failed: ${error.message}`);
            console.log('   Details:', JSON.stringify(error, null, 2));
        } else {
            console.log('✅ Insert successful!');
            console.log('   ID:', data.id);

            // Cleanup
            console.log('3. Cleaning up...');
            await supabase.from('users').delete().eq('id', data.id);
            console.log('   Cleaned up');
        }

        process.exit(0);
    } catch (error: any) {
        console.error('❌ Error:', error.message);
        process.exit(1);
    }
}

testCreateUser();
