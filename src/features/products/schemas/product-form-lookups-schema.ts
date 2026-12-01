import { z } from "zod";

export const categoriesSchema = z.array(
  z.object({
    id: z.uuid(),
    name: z.string(),
    parent_id: z.uuid().nullable(),
  }),
);
