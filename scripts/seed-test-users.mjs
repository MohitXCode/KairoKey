import { readFileSync } from "fs";
import { resolve } from "path";
import { createClient } from "@supabase/supabase-js";

// Read .env.local
const envPath = resolve(process.cwd(), ".env.local");
const envContent = readFileSync(envPath, "utf-8");
const envVars = {};
for (const line of envContent.split("\n")) {
  const trimmed = line.trim();
  if (!trimmed || trimmed.startsWith("#")) continue;
  const [key, ...val] = trimmed.split("=");
  if (key && val.length > 0) {
    envVars[key.trim()] = val.join("=").trim().replace(/^["']|["']$/g, "");
  }
}

const supabaseUrl = envVars["NEXT_PUBLIC_SUPABASE_URL"];
const serviceKey = envVars["SUPABASE_SERVICE_ROLE_KEY"];

if (!supabaseUrl || !serviceKey) {
  console.error("Missing Supabase credentials in .env.local");
  process.exit(1);
}

const supabase = createClient(supabaseUrl, serviceKey, {
  auth: { autoRefreshToken: false, persistSession: false },
});

const testUsers = [
  {
    email: "testuser@kairokey.dev",
    password: "TestUser123!@",
    displayName: "Kairo Tester",
    persona: "coder",
  },
  {
    email: "alex.coder@kairokey.dev",
    password: "TestCoder123!@",
    displayName: "Alex Coder",
    persona: "coder",
  },
  {
    email: "sam.office@kairokey.dev",
    password: "TestOffice123!@",
    displayName: "Sam Office",
    persona: "office",
  },
  {
    email: "jordan.student@kairokey.dev",
    password: "TestSchool123!@",
    displayName: "Jordan Student",
    persona: "school",
  },
];

async function seed() {
  console.log("Seeding test users into Supabase...");

  for (const u of testUsers) {
    // Check if user already exists
    const { data: listData } = await supabase.auth.admin.listUsers();
    let existing = listData?.users.find((user) => user.email === u.email);

    let userId;
    if (existing) {
      console.log(`User ${u.email} already exists (ID: ${existing.id}). Updating password & email confirmation...`);
      userId = existing.id;
      await supabase.auth.admin.updateUserById(userId, {
        password: u.password,
        email_confirm: true,
        user_metadata: { display_name: u.displayName },
      });
    } else {
      console.log(`Creating user ${u.email}...`);
      const { data: createData, error: createError } = await supabase.auth.admin.createUser({
        email: u.email,
        password: u.password,
        email_confirm: true,
        user_metadata: { display_name: u.displayName },
      });

      if (createError) {
        console.error(`Failed to create ${u.email}:`, createError.message);
        continue;
      }
      userId = createData.user.id;
      console.log(`Created user ${u.email} with ID: ${userId}`);
    }

    // Upsert profile
    const { error: profileError } = await supabase
      .from("profiles")
      .upsert({
        user_id: userId,
        display_name: u.displayName,
        persona: u.persona,
      });

    if (profileError) {
      console.error(`Error updating profile for ${u.email}:`, profileError.message);
    } else {
      console.log(`✓ Profile synced for ${u.email} (${u.displayName}, persona: ${u.persona})`);
    }
  }

  console.log("\nAll test users seeded successfully!");
}

seed().catch(console.error);
