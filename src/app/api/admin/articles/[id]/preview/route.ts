import {
  publicationPreviewHandler,
  type PublicationContext,
} from "@/features/blog/articles/publication-handlers";

export const GET = (request: Request, context: PublicationContext) =>
  publicationPreviewHandler(request, context);
