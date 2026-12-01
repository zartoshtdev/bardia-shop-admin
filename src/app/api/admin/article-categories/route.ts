import { editorialGet, editorialPost } from "@/features/blog/server/editorial-handlers";

export const GET = (request: Request) => editorialGet(request, "categories");

export const POST = (request: Request) => editorialPost(request, "categories");
