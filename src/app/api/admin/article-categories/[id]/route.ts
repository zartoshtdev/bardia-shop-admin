import {
  editorialPatch,
  type EditorialRouteContext,
} from "@/features/blog/server/editorial-handlers";

export const PATCH = (request: Request, context: EditorialRouteContext) =>
  editorialPatch(request, "categories", context);
