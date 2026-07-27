const { createClient } = require('@supabase/supabase-js');
const supabaseUrl = 'https://ihpkfjxblnhypjgnoknb.supabase.co';
const supabaseAnonKey = 'sb_publishable_B35lifEoOrJWe5dHs_QAWw_tNt1xyfp';

const client = createClient(supabaseUrl, supabaseAnonKey);

async function check() {
  console.log('Testing schema insert...');
  
  // Test 1: Web Schema
  const resWeb = await client.from('meal_plans').insert({
    user_id: '00000000-0000-0000-0000-000000000000',
    date: '2026-07-02',
    breakfast_items: [],
    lunch_items: [],
    snack_items: [],
    dinner_items: []
  });
  console.log('Web schema insert result:');
  console.log('Error:', resWeb.error);

  // Test 2: Mobile Schema
  const resMobile = await client.from('meal_plans').insert({
    user_id: '00000000-0000-0000-0000-000000000000',
    date: '2026-07-02',
    meals: []
  });
  console.log('Mobile schema insert result:');
  console.log('Error:', resMobile.error);
}

check();
