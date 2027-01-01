// Seed the demo auth users into LOCAL Supabase. The `handle_new_user` trigger
// materialises each profile from user_metadata and assigns the lone farm.
// Run AFTER `supabase start` + migrations/seed.
//
//   pnpm db:test:seed        (loads ../../.env.test for the local URL + service key)
//
// Idempotent: re-running reports users that already exist, then ensures both
// profiles are active owners/workers on the seeded farm.
import dotenv from "dotenv";
import { createClient } from "@supabase/supabase-js";

dotenv.config({ path: new URL("../../../.env.test", import.meta.url).pathname });

const url = process.env.NEXT_PUBLIC_SUPABASE_URL ?? process.env.SUPABASE_URL;
const key = process.env.SUPABASE_SECRET_KEY ?? process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!url || !key) {
  console.error("Missing NEXT_PUBLIC_SUPABASE_URL / SUPABASE_SECRET_KEY — fill .env.test from `supabase status`.");
  process.exit(1);
}

const admin = createClient(url, key, { auth: { autoRefreshToken: false, persistSession: false } });

const { data: farm, error: farmError } = await admin.from("farms").select("id").eq("name", "Vayumukhi Dairy").maybeSingle();
if (farmError || !farm) {
  console.error("Seed farm missing — apply migrations (including 0002 seed) first.");
  process.exit(1);
}

const users = [
  { email: "owner@example.test", password: "farm-demo-1", user_metadata: { name: "Owner", role: "owner", farm_id: farm.id } },
  { email: "suresh@worker.vmd.local", password: "123456", user_metadata: { name: "Suresh", role: "worker", farm_id: farm.id } },
];

for (const u of users) {
  const { error } = await admin.auth.admin.createUser({ ...u, email_confirm: true });
  if (error && !/already|registered|exists/i.test(error.message)) {
    console.error(`failed: ${u.email} — ${error.message}`);
    process.exit(1);
  }
  console.log(`${error ? "exists " : "created"}: ${u.email}  (${u.user_metadata.role})`);
}

const { data: listed, error: listError } = await admin.auth.admin.listUsers({ perPage: 200 });
if (listError) {
  console.error(listError.message);
  process.exit(1);
}

for (const u of users) {
  const found = listed.users.find((row) => row.email === u.email);
  if (!found) {
    console.error(`missing auth user after seed: ${u.email}`);
    process.exit(1);
  }
  const { error } = await admin.from("profiles").upsert({
    id: found.id,
    farm_id: farm.id,
    name: u.user_metadata.name,
    role: u.user_metadata.role,
    email: u.email,
    status: "active",
    approved_at: new Date().toISOString(),
  });
  if (error) {
    console.error(`profile upsert failed for ${u.email}: ${error.message}`);
    process.exit(1);
  }
}

console.log("Demo auth users ready.");
