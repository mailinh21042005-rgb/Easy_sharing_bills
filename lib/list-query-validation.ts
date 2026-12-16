import { z } from "zod";

const listQuerySchema = z.object({
  q: z.string().trim().max(100),

  sort: z.enum(["default", "az", "za"]),

  page: z
    .string()
    .regex(/^[1-9]\d*$/)
    .transform(Number)
    .pipe(z.number().int().positive()),
});

export function validateListQuery(
  searchParams: URLSearchParams
) {
  return listQuerySchema.safeParse({
    q: searchParams.get("q") ?? "",
    sort: searchParams.get("sort") ?? "default",
    page: searchParams.get("page") ?? "1",
  });
}

const groupListQuerySchema = listQuerySchema.extend({
  role: z.enum(["all", "admin", "member"]),
});

export function validateGroupListQuery(
  searchParams: URLSearchParams
) {
  return groupListQuerySchema.safeParse({
    q: searchParams.get("q") ?? "",
    sort: searchParams.get("sort") ?? "default",
    page: searchParams.get("page") ?? "1",
    role: searchParams.get("role") ?? "all",
  });
}