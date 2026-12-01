import { postEventRetry, type JobContext } from "@/features/blog/operations/handlers";

export const runtime = "nodejs";

export const POST = (request: Request, ctx: JobContext) => postEventRetry(request, ctx);
