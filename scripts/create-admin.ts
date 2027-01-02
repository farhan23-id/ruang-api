import "dotenv/config";
import { z } from "zod";
import { supabaseAdmin } from "../src/config/supabase.js";
import { prisma } from "../src/lib/prisma.js";
import { createClient } from "@supabase/supabase-js";
import { env } from "../src/config/env.js";

const adminSchema = z.object({
  ADMIN_EMAIL: z.email(),
  ADMIN_PASSWORD: z.string().min(8),
  ADMIN_NAME: z.string().trim().min(1),
});

async function getOwnedUserId(email: string, password: string) {
  const { data, error } = await supabaseAdmin.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
  });

  if (!error) return data.user.id;
  if (error.code !== "email_exists") {
    throw new Error(`Gagal membuat user: ${error.message}`);
  }

  // client terpisah agar sesi login tidak menempel di supabaseAdmin
  const authClient = createClient(env.SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const login = await authClient.auth.signInWithPassword({ email, password });

  if (login.error) {
    throw new Error(
      "Email sudah terdaftar dan tidak bisa login dengan ADMIN_PASSWORD. Dibatalkan.",
    );
  }

  return login.data.user.id;
}

async function main() {
  const admin = adminSchema.parse(process.env);
  const email = admin.ADMIN_EMAIL.toLowerCase();

  const existing = await prisma.profile.findUnique({ where: { email } });
  const userId =
    existing?.role === "ADMIN" ? existing.id : await getOwnedUserId(email, admin.ADMIN_PASSWORD);

  const { error } = await supabaseAdmin.auth.admin.updateUserById(userId, {
    user_metadata: { display_name: admin.ADMIN_NAME },
  });
  if (error) {
    throw new Error(`Gagal mengisi display name: ${error.message}`);
  }

  await prisma.profile.upsert({
    where: { id: userId },
    update: { role: "ADMIN" },
    create: { id: userId, email, fullName: admin.ADMIN_NAME, role: "ADMIN" },
  });

  console.log("Akun admin siap.");
}

try {
  await main();
} catch (error) {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
} finally {
  await prisma.$disconnect();
}
