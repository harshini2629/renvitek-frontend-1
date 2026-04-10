const { createClient } = require("@supabase/supabase-js");
const supabase = createClient("https://bleakokntceununukgzk.supabase.co", "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImJsZWFrb2tudGNldW51bnVrZ3prIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzM3OTQ5NTIsImV4cCI6MjA4OTM3MDk1Mn0.22f-de7q1RVsyc5g6edRAAZrUZc28MSaGA9sL3i6E0E");

async function checkData() {
  const { data, error } = await supabase
    .from("rrr")
    .select("*")
    .order("created_stamp", { ascending: false })
    .limit(20);

  if (error) {
    console.error("ERROR:", error.message);
    return;
  }

  console.log("LAST 20 RRR ENTRIES:");
  data.forEach(r => {
    console.log(`ID: ${r.id} | Date: ${r.entry_date} | Plant: ${r.plant_id} | Label: ${r.digester_label} | By: ${r.data_entered_by} | Created: ${r.created_stamp}`);
  });
}

checkData();
