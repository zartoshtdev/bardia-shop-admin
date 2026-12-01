import { articleList } from "@/features/blog/articles/handlers";

export const GET = (request: Request) => articleList(request);
