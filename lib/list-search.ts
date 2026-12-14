export type ListKind = "friends" | "groups";
export type ListScope = "all" | "name" | "username" | "member";
export type ListSort = "recent" | "az" | "za";
export type ListQuery = { q: string; scope: ListScope; sort: ListSort; page: number };

export type SearchItem = {
  name: string;
  username?: string | null;
  members?: Array<string | { name?: string }>;
};

export const LIST_PAGE_SIZE = 12;
export const SEARCH_MAX_LENGTH = 100;

export function readListQuery(params: Pick<URLSearchParams, "get">, kind: ListKind): ListQuery {
  const rawScope = params.get("scope");
  const scope = rawScope === "name" ||
    (kind === "friends" && rawScope === "username") ||
    (kind === "groups" && rawScope === "member") ? rawScope : "all";
  const rawSort = params.get("sort");
  const sort = rawSort === "az" || rawSort === "za" ? rawSort : "recent";
  const rawPage = params.get("page") ?? "";
  const parsed = Number(rawPage);
  const page = /^\d+$/.test(rawPage) && Number.isSafeInteger(parsed) && parsed >= 1 ? parsed : 1;
  return { q: (params.get("q") ?? "").trim().slice(0, SEARCH_MAX_LENGTH), scope, sort, page };
}

export function writeListQuery(current: string, query: ListQuery): string {
  const params = new URLSearchParams(current);
  for (const key of ["q", "scope", "sort", "page"]) params.delete(key);
  if (query.q.trim()) params.set("q", query.q.trim().slice(0, SEARCH_MAX_LENGTH));
  if (query.scope !== "all") params.set("scope", query.scope);
  if (query.sort !== "recent") params.set("sort", query.sort);
  if (query.page > 1) params.set("page", String(query.page));
  return params.toString();
}

export function normalizeSearch(value: string): string {
  return value.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/đ/g, "d").trim().replace(/\s+/g, " ");
}

export function filterList<T extends SearchItem>(items: readonly T[], kind: ListKind, query: ListQuery): T[] {
  const keyword = normalizeSearch(query.q);
  const result = items.filter((item) => {
    if (!keyword) return true;
    const matchesName = normalizeSearch(item.name).includes(keyword);
    const matchesOther = kind === "friends"
      ? normalizeSearch(item.username ?? "").includes(keyword.replace(/^@/, "")) && keyword !== "@"
      : (item.members ?? []).some((member) => normalizeSearch(typeof member === "string" ? member : member.name ?? "").includes(keyword));
    if (query.scope === "name") return matchesName;
    if (query.scope === "username" || query.scope === "member") return matchesOther;
    return matchesName || matchesOther;
  });
  if (query.sort !== "recent") {
    const direction = query.sort === "az" ? 1 : -1;
    result.sort((a, b) => direction * a.name.localeCompare(b.name, "vi", { sensitivity: "base" }));
  }
  return result;
}

export function paginateList<T>(items: readonly T[], requestedPage: number) {
  const totalPages = Math.max(1, Math.ceil(items.length / LIST_PAGE_SIZE));
  const page = Math.max(1, Math.min(requestedPage, totalPages));
  return { page, totalPages, items: items.slice((page - 1) * LIST_PAGE_SIZE, page * LIST_PAGE_SIZE) };
}
