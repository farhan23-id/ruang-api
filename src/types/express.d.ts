import type { User } from "@supabase/supabase-js";
import type { Profile } from "../generated/prisma/client.js";

declare global {
  namespace Express {
    interface Request {
      authUser?: User;
      user?: Profile;
    }
  }
}
