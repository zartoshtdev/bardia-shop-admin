import { getEvents } from "@/features/blog/operations/handlers";

export const runtime = "nodejs";

export const GET = (request: Request) => getEvents(request);
