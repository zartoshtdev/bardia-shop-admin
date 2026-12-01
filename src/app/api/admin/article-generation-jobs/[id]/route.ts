import { getJob, type JobContext } from "@/features/blog/operations/handlers";

export const runtime = "nodejs";

export const GET = (request: Request, ctx: JobContext) => getJob(request, ctx);
