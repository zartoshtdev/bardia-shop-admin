import {
  publicationActionHandler,
  type PublicationContext,
} from "@/features/blog/articles/publication-handlers";

export const POST = (request: Request, context: PublicationContext) =>
  publicationActionHandler(request, context, "unpublish");
