import {
  revisionsDetail,
  type RevisionItemContext,
} from "@/features/blog/articles/revision-handlers";

export const GET = (request: Request, context: RevisionItemContext) =>
  revisionsDetail(request, context);
