import type { User } from "@supabase/supabase-js";
import { AppError } from "../../lib/errors.js";
import { prisma } from "../../lib/prisma.js";

export async function syncProfile(user: User) {
  if (!user.email) {
    throw new AppError(400, "Akun tidak memiliki email");
  }

  const metadataName: unknown = user.user_metadata.full_name;
  const fullName =
    typeof metadataName === "string" && metadataName.trim()
      ? metadataName.trim()
      : (user.email.split("@")[0] ?? user.email);

  const profile = await prisma.profile.upsert({
    where: { id: user.id },
    update: {},
    create: { id: user.id, email: user.email, fullName },
  });

  if (!profile.isActive) {
    throw new AppError(403, "Akun dinonaktifkan");
  }

  return profile;
}
