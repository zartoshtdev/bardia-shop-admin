import {
  revisionsRestore,
  type RevisionItemContext,
} from "@/features/blog/articles/revision-handlers";

export const POST = (request: Request, context: RevisionItemContext) =>
  revisionsRestore(request, context);
