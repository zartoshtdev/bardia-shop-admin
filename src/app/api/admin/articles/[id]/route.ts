import { publicationActionHandler } from "@/features/blog/articles/publication-handlers";
import {
  articleDetail,
  articleUpdate,
  type ArticleContext,
} from "@/features/blog/articles/handlers";

export const GET = (request: Request, context: ArticleContext) => articleDetail(request, context);

export const PATCH = (request: Request, context: ArticleContext) => articleUpdate(request, context);
export const DELETE = (request: Request, context: ArticleContext) =>
  publicationActionHandler(request, context, "delete");
