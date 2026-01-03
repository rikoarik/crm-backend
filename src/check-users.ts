import { createClient, SupabaseClient } from '@supabase/supabase-js';
import * as dotenv from 'dotenv';
import * as path from 'path';
import * as bcrypt from 'bcrypt';

// Load environment variables
dotenv.config({ path: path.join(__dirname, '..', '.env') });

async function checkAndCreateUser() {
    try {
        console.log('🔍 Checking users in database...\n');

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

        // Check existing users
        console.log('📋 Existing Users:');
        const { data: users, error: usersError } = await supabase
            .from('users')
            .select('id, username, email, role, is_active');

        if (usersError) {
            console.log(`   ❌ Error: ${usersError.message}`);
        } else if (users && users.length > 0) {
            users.forEach((user, index) => {
                console.log(`   ${index + 1}. Username: ${user.username}`);
                console.log(`      Email: ${user.email}`);
                console.log(`      Role: ${user.role}`);
                console.log(`      Active: ${user.is_active}`);
                console.log('');
            });
        } else {
            console.log('   No users found');
        }

        // Check if superadmin exists
        const superadminExists = users?.some(u => u.username === 'superadmin');

        if (!superadminExists) {
            console.log('⚠️  No superadmin user found. Creating one...\n');

            const passwordHash = await bcrypt.hash('admin123', 10);

            const { data: newUser, error: insertError } = await supabase
                .from('users')
                .insert([{
                    username: 'superadmin',
                    email: 'superadmin@example.com',
                    password_hash: passwordHash,
                    role: 'superadmin',
                    is_active: true,
                }])
                .select()
                .single();

            if (insertError) {
                console.log(`   ❌ Failed to create superadmin: ${insertError.message}`);
            } else {
                console.log('✅ Superadmin created successfully!');
                console.log('   Username: superadmin');
                console.log('   Password: admin123');
            }
        } else {
            console.log('ℹ️  Superadmin already exists');
            console.log('   If you forgot the password, you can reset it manually');
        }

        process.exit(0);
    } catch (error: any) {
        console.error('❌ Error:', error.message);
        process.exit(1);
    }
}

checkAndCreateUser();
