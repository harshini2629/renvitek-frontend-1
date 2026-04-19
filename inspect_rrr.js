const { createClient } = require("@supabase/supabase-js");
const fs = require('fs');
const path = require('path');

// Try to load env from backend directory
const envPath = path.resolve(__dirname, '../backend/.env');
const envContent = fs.readFileSync(envPath, 'utf8');
const env = {};
envContent.split('\n').forEach(line => {
    const [key, value] = line.split('=');
    if (key && value) env[key.trim()] = value.trim();
});

const supabase = createClient(env.SUPABASE_URL, env.SUPABASE_ANON_KEY);

async function inspectTable() {
  const table = 'rrr';
  console.log(`Inspecting table: ${table}`);
  
  const { data, error } = await supabase
    .from(table)
    .select('*')
    .limit(1);

  if (error) {
    console.error("ERROR:", error.message);
    return;
  }

  if (data && data.length > 0) {
    console.log("COLUMNS FOUND:", Object.keys(data[0]).join(', '));
  } else {
    console.log("No data found to inspect columns.");
  }
}

inspectTable();
