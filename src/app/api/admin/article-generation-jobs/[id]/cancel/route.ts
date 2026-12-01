import { postJobAction, type JobContext } from "@/features/blog/operations/handlers";

export const runtime = "nodejs";

export const POST = (request: Request, ctx: JobContext) => postJobAction(request, ctx, "cancel");
