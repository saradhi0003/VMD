// Synthetic operational rows for local screenshots and demos.
// Safe to re-run: skips a table when the farm already has rows of that kind.
import { createClient } from "@supabase/supabase-js";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

function loadEnv(file) {
  try {
    for (const line of readFileSync(file, "utf8").split("\n")) {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith("#")) continue;
      const eq = trimmed.indexOf("=");
      if (eq < 1) continue;
      const key = trimmed.slice(0, eq);
      const value = trimmed.slice(eq + 1);
      if (process.env[key] == null || process.env[key] === "") process.env[key] = value;
    }
  } catch {
    // optional file
  }
}

const root = resolve(new URL(".", import.meta.url).pathname, "../../..");
loadEnv(resolve(root, ".env.test"));
loadEnv(resolve(root, ".env.local"));

const url = process.env.NEXT_PUBLIC_SUPABASE_URL ?? process.env.SUPABASE_URL;
const key = process.env.SUPABASE_SECRET_KEY ?? process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!url || !key) {
  console.error("Missing Supabase URL / service key. Fill .env.test from `supabase status`.");
  process.exit(1);
}

const db = createClient(url, key, { auth: { autoRefreshToken: false, persistSession: false } });

const { data: farm, error: farmError } = await db.from("farms").select("id").eq("name", "Vayumukhi Dairy").maybeSingle();
if (farmError || !farm) {
  console.error("Seed farm missing.");
  process.exit(1);
}

const farmId = farm.id;
const { data: animals } = await db.from("animals").select("id,tag,status").eq("farm_id", farmId);
const milking = (animals ?? []).filter((a) => a.status === "milking");
if (milking.length === 0) {
  console.error("No milking animals in seed.");
  process.exit(1);
}

const { count: milkCount } = await db.from("milk_sessions").select("id", { count: "exact", head: true }).eq("farm_id", farmId);
if (!milkCount) {
  const litresByTag = { "VD-C01": 6.8, "VD-B02": 8.1, "VD-C05": 7.4 };
  const rows = [];
  for (let i = 13; i >= 0; i--) {
    const d = new Date();
    d.setUTCDate(d.getUTCDate() - i);
    const session_date = d.toISOString().slice(0, 10);
    for (const animal of milking) {
      const base = litresByTag[animal.tag] ?? 6.5;
      for (const shift of ["morning", "evening"]) {
        const wobble = ((i + animal.tag.length + (shift === "evening" ? 1 : 0)) % 5) * 0.1;
        rows.push({
          farm_id: farmId,
          session_date,
          shift,
          animal_id: animal.id,
          litres: Number((base / 2 + wobble).toFixed(2)),
          fat_pct: shift === "morning" ? 4.2 : 4.0,
          snf_pct: 8.6,
          source: "manual",
        });
      }
    }
  }
  const { error } = await db.from("milk_sessions").insert(rows);
  if (error) {
    console.error("milk_sessions:", error.message);
    process.exit(1);
  }
  console.log(`inserted ${rows.length} milk sessions`);
} else {
  console.log("milk_sessions already present");
}

const { count: customerCount } = await db.from("customers").select("id", { count: "exact", head: true }).eq("farm_id", farmId);
let customers = [];
if (!customerCount) {
  const { data, error } = await db
    .from("customers")
    .insert([
      { farm_id: farmId, name: "North Lane Household", route: "North", address: "North lane" },
      { farm_id: farmId, name: "Market Kitchen", route: "Market", address: "Market road" },
      { farm_id: farmId, name: "Temple Street Store", route: "Temple", address: "Temple street" },
    ])
    .select("id,name");
  if (error) {
    console.error("customers:", error.message);
    process.exit(1);
  }
  customers = data ?? [];
  console.log(`inserted ${customers.length} customers`);
} else {
  const { data } = await db.from("customers").select("id,name").eq("farm_id", farmId);
  customers = data ?? [];
  console.log("customers already present");
}

const { data: products } = await db.from("products").select("id,slug,price_minor").eq("farm_id", farmId);
const milk = (products ?? []).find((p) => p.slug === "milk");

const { count: salesCount } = await db.from("sales").select("id", { count: "exact", head: true }).eq("farm_id", farmId);
if (!salesCount && milk && customers.length) {
  const rows = [];
  for (let i = 13; i >= 0; i--) {
    const d = new Date();
    d.setUTCDate(d.getUTCDate() - i);
    d.setUTCHours(7, 30, 0, 0);
    const customer = customers[i % customers.length];
    const qty = 8 + (i % 4);
    rows.push({
      farm_id: farmId,
      customer_id: customer.id,
      product_id: milk.id,
      occurred_at: d.toISOString(),
      qty,
      amount_minor: qty * milk.price_minor,
    });
  }
  const { error } = await db.from("sales").insert(rows);
  if (error) {
    console.error("sales:", error.message);
    process.exit(1);
  }
  console.log(`inserted ${rows.length} sales`);
} else {
  console.log("sales already present or products missing");
}

const { count: expenseCount } = await db.from("expenses").select("id", { count: "exact", head: true }).eq("farm_id", farmId);
if (!expenseCount) {
  const { error } = await db.from("expenses").insert([
    { farm_id: farmId, occurred_at: new Date(Date.now() - 2 * 86400000).toISOString(), category: "feed", description: "Green fodder", amount_minor: 180000 },
    { farm_id: farmId, occurred_at: new Date(Date.now() - 5 * 86400000).toISOString(), category: "veterinary", description: "Routine check", amount_minor: 75000 },
    { farm_id: farmId, occurred_at: new Date(Date.now() - 9 * 86400000).toISOString(), category: "utilities", description: "Shed power", amount_minor: 42000 },
  ]);
  if (error) {
    console.error("expenses:", error.message);
    process.exit(1);
  }
  console.log("inserted expenses");
} else {
  console.log("expenses already present");
}

const { count: reminderCount } = await db.from("reminders").select("id", { count: "exact", head: true }).eq("farm_id", farmId);
if (!reminderCount) {
  const soon = new Date(Date.now() + 2 * 86400000).toISOString();
  const later = new Date(Date.now() + 5 * 86400000).toISOString();
  const { error } = await db.from("reminders").insert([
    { farm_id: farmId, due_at: soon, type: "doctor", title: "Hoof check for Nandi", priority: "high" },
    { farm_id: farmId, due_at: later, type: "feed", title: "Reorder mineral mix", priority: "medium" },
  ]);
  if (error) {
    console.error("reminders:", error.message);
    process.exit(1);
  }
  console.log("inserted reminders");
} else {
  console.log("reminders already present");
}

console.log("Demo operational seed ready.");
