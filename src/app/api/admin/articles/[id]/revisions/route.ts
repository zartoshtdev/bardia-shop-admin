import {
  revisionsList,
  type RevisionListContext,
} from "@/features/blog/articles/revision-handlers";

export const GET = (request: Request, context: RevisionListContext) =>
  revisionsList(request, context);
