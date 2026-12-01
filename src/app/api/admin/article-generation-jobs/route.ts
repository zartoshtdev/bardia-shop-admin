import { getJobs, postJob } from "@/features/blog/operations/handlers";

export const runtime = "nodejs";

export const GET = (request: Request) => getJobs(request);
export const POST = (request: Request) => postJob(request);
