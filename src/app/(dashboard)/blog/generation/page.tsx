import { createHash } from "node:crypto";
import type { Metadata } from "next";
import { GenerationStudio } from "@/features/blog/operations/generation-studio";
import { getBackendOrigin } from "@/server/config/backend-env";
import { readAdminSessionToken } from "@/server/session/admin-session";

export const metadata: Metadata = {
  title: "تولید مقاله",
};

export const dynamic = "force-dynamic";

export default async function GenerationPage() {
  const token = await readAdminSessionToken();

  // This identifier only scopes tab-local recovery.
  // It is NOT an authentication token.
  const scope = createHash("sha256")
    .update(`${getBackendOrigin()}|shared-admin|${token ?? "unauthenticated"}`)
    .digest("hex")
    .slice(0, 24);

  return <GenerationStudio recoveryScope={scope} />;
}
