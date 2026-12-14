import { describe, expect, it } from "vitest";
import { filterList, normalizeSearch, paginateList, readListQuery, writeListQuery, type ListKind } from "../lib/list-search";

const query = (value: string, kind: ListKind = "friends") => readListQuery(new URLSearchParams(value), kind);
const friends = [
  { name: "Nguyễn Mai Linh", username: "mai" },
  { name: "Vũ Nguyệt Ánh", username: "alison" },
  { name: "Đỗ Nhi", username: "nhi" },
];
const groups = [
  { name: "Ăn uống", members: [{ name: "Ánh" }] },
  { name: "Du lịch", members: ["Linh"] },
];

describe("Search & Filter", () => {
  it("normalizes Vietnamese accents, đ, case and whitespace", () => {
    expect(normalizeSearch("  ĐỖ  Nhi ")).toBe("do nhi");
    expect(filterList(friends, "friends", query("q=NGUYEN+MAI"))).toEqual([friends[0]]);
  });
  it("finds username with @ and respects the selected field", () => {
    expect(filterList(friends, "friends", query("q=%40alison"))).toEqual([friends[1]]);
    expect(filterList(friends, "friends", query("q=alison&scope=name"))).toEqual([]);
    expect(filterList(friends, "friends", query("q=nhi&scope=username"))).toEqual([friends[2]]);
    expect(filterList(friends, "friends", query("q=%40"))).toEqual([]);
  });
  it("finds groups by name or member without mixing fields", () => {
    expect(filterList(groups, "groups", query("q=an+uong", "groups"))).toEqual([groups[0]]);
    expect(filterList(groups, "groups", query("q=anh&scope=member", "groups"))).toEqual([groups[0]]);
    expect(filterList(groups, "groups", query("q=linh&scope=name", "groups"))).toEqual([]);
  });
  it("validates URL values", () => {
    expect(query("page=-2&scope=member&sort=x")).toEqual({ q: "", scope: "all", sort: "recent", page: 1 });
    expect(query("page=1e3").page).toBe(1);
    expect(query("page=999999999999999999999").page).toBe(1);
    expect(query("q=" + "a".repeat(150)).q).toHaveLength(100);
  });
  it("preserves unrelated URL params and resets page on a new search", () => {
    expect(writeListQuery("keep=1&page=5", query("q=anh&scope=name&sort=az"))).toBe("keep=1&q=anh&scope=name&sort=az");
    expect(writeListQuery("q=anh&page=3&sort=az", query(""))).toBe("");
    expect(query(writeListQuery("", query("q=anh&page=3")))).toEqual(query("q=anh&page=3"));
  });
  it("paginates 12 items and handles out-of-range and empty results", () => {
    const items = Array.from({ length: 25 }, (_, i) => i);
    expect(paginateList(items, 2)).toEqual({ page: 2, totalPages: 3, items: items.slice(12, 24) });
    expect(paginateList([1], 99)).toEqual({ page: 1, totalPages: 1, items: [1] });
    expect(paginateList([], 2)).toEqual({ page: 1, totalPages: 1, items: [] });
  });
  it("sorts without changing the original list", () => {
    const items = [{ name: "B" }, { name: "A" }];
    expect(filterList(items, "friends", query("sort=az")).map((x) => x.name)).toEqual(["A", "B"]);
    expect(filterList(items, "friends", query("sort=za")).map((x) => x.name)).toEqual(["B", "A"]);
    expect(filterList(items, "friends", query("")).map((x) => x.name)).toEqual(["B", "A"]);
    expect(items.map((x) => x.name)).toEqual(["B", "A"]);
  });
});
