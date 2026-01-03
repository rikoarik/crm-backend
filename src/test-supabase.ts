import { createClient, SupabaseClient } from '@supabase/supabase-js';
import * as dotenv from 'dotenv';
import * as path from 'path';

// Load environment variables
dotenv.config({ path: path.join(__dirname, '..', '.env') });

async function testSupabaseConnection() {
  try {
    console.log('🔍 Testing Supabase connection...\n');

    // Get configuration
    const supabaseUrl = process.env.SUPABASE_URL;
    const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

    // Test 1: Check configuration
    console.log('📋 Configuration:');
    console.log(`   SUPABASE_URL: ${supabaseUrl || '❌ NOT SET'}`);
    console.log(`   SERVICE_ROLE_KEY: ${supabaseServiceKey ? '✅ SET (hidden)' : '❌ NOT SET'}\n`);

    if (!supabaseUrl || !supabaseServiceKey) {
      console.error('❌ Missing required environment variables!');
      console.error('   Please set SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in .env file');
      process.exit(1);
    }

    // Create Supabase client
    const supabase: SupabaseClient = createClient(supabaseUrl, supabaseServiceKey, {
      auth: {
        autoRefreshToken: false,
        persistSession: false,
      },
    });

    // Test 2: Test connection with a simple query
    console.log('🧪 Test 1: Testing basic connection...');
    const { data: testData, error: testError } = await supabase
      .from('provinces')
      .select('count')
      .limit(1);

    if (testError) {
      console.log(`   ❌ Connection failed: ${testError.message}`);
      if (testError.message.includes('relation') || testError.message.includes('does not exist')) {
        console.log('   ⚠️  Table might not exist. Run migrations first.');
      } else if (testError.message.includes('JWT')) {
        console.log('   ⚠️  Authentication error. Check SERVICE_ROLE_KEY.');
      }
    } else {
      console.log('   ✅ Connection successful!');
    }

    // Test 3: Check if tables exist
    console.log('\n🧪 Test 2: Checking required tables...');
    const tables = ['users', 'provinces', 'leads'];
    
    for (const table of tables) {
      const { error } = await supabase.from(table).select('*').limit(1);
      if (error) {
        if (error.message.includes('relation') || error.message.includes('does not exist')) {
          console.log(`   ❌ Table '${table}' does not exist`);
        } else {
          console.log(`   ⚠️  Table '${table}' exists but error: ${error.message}`);
        }
      } else {
        console.log(`   ✅ Table '${table}' exists`);
      }
    }

    // Test 4: Count records
    console.log('\n🧪 Test 3: Counting records...');
    
    const { count: provincesCount, error: provincesError } = await supabase
      .from('provinces')
      .select('*', { count: 'exact', head: true });
    
    if (provincesError) {
      console.log(`   ⚠️  Provinces: Error - ${provincesError.message}`);
    } else {
      console.log(`   📊 Provinces: ${provincesCount ?? 0} records`);
    }

    const { count: usersCount, error: usersError } = await supabase
      .from('users')
      .select('*', { count: 'exact', head: true });
    
    if (usersError) {
      console.log(`   ⚠️  Users: Error - ${usersError.message}`);
    } else {
      console.log(`   📊 Users: ${usersCount ?? 0} records`);
    }

    const { count: leadsCount, error: leadsError } = await supabase
      .from('leads')
      .select('*', { count: 'exact', head: true });
    
    if (leadsError) {
      console.log(`   ⚠️  Leads: Error - ${leadsError.message}`);
    } else {
      console.log(`   📊 Leads: ${leadsCount ?? 0} records`);
    }

    // Test 5: Test insert (if provinces table is empty)
    if (provincesCount === 0) {
      console.log('\n🧪 Test 4: Testing insert operation...');
      // Use code as id (matching migration schema)
      const testId = 'TEST';
      const { data: insertData, error: insertError } = await supabase
        .from('provinces')
        .insert([{ id: testId, code: 'TEST', name: 'Test Province' }])
        .select()
        .single();

      if (insertError) {
        console.log(`   ❌ Insert failed: ${insertError.message}`);
      } else {
        console.log('   ✅ Insert successful!');
        
        // Clean up test data
        const { error: deleteError } = await supabase.from('provinces').delete().eq('id', testId);
        if (deleteError) {
          console.log(`   ⚠️  Cleanup failed: ${deleteError.message}`);
        } else {
          console.log('   🧹 Test data cleaned up');
        }
      }
    } else {
      console.log('\n🧪 Test 4: Skipping insert test (provinces table not empty)');
    }

    // Test 6: Test query with join
    console.log('\n🧪 Test 5: Testing query with join...');
    const { data: userWithProvince, error: joinError } = await supabase
      .from('users')
      .select(`
        id,
        username,
        role,
        provinces (
          id,
          name
        )
      `)
      .limit(1);

    if (joinError) {
      console.log(`   ⚠️  Join query error: ${joinError.message}`);
    } else {
      console.log('   ✅ Join query successful!');
      if (userWithProvince && userWithProvince.length > 0) {
        console.log(`   📝 Sample: ${JSON.stringify(userWithProvince[0], null, 2)}`);
      }
    }

    console.log('\n✅ Supabase connection test completed!');
    console.log('\n📝 Summary:');
    console.log(`   - Connection: ${testError ? '❌ Failed' : '✅ Success'}`);
    console.log(`   - Tables checked: ${tables.length}`);
    console.log(`   - Provinces: ${provincesCount ?? 0} records`);
    console.log(`   - Users: ${usersCount ?? 0} records`);
    console.log(`   - Leads: ${leadsCount ?? 0} records`);
    
    process.exit(0);
  } catch (error: any) {
    console.error('\n❌ Test failed with error:');
    console.error(error.message);
    if (error.message.includes('Supabase URL and Service Role Key')) {
      console.error('\n💡 Make sure you have set SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in .env file');
    }
    process.exit(1);
  }
}

testSupabaseConnection();
