import { describe, expect, it } from "vitest";

import {
  normalizeSearchText,
  searchFriends,
  sortByName,
  paginate,
} from "../lib/list-query";

const friends = [
  {
    id: "1",
    name: "Nguyễn Văn An",
    username: "an",
  },
  {
    id: "2",
    name: "Trần Mai Linh",
    username: "mailinh",
  },
  {
    id: "3",
    name: "Đỗ Minh",
    username: null,
  },
];

describe("normalizeSearchText", () => {
  it("normalizes Vietnamese text", () => {
    expect(
      normalizeSearchText("  ĐỖ   Minh  ")
    ).toBe("do minh");
  });
});

describe("searchFriends", () => {
  it("returns all friends for an empty query", () => {
    expect(searchFriends(friends, "")).toEqual(friends);
  });

  it("handles whitespace-only queries", () => {
    expect(searchFriends(friends, "   ")).toEqual(friends);
  });

  it("searches Vietnamese names without accents", () => {
    expect(searchFriends(friends, "nguyen")).toEqual([
      friends[0],
    ]);
  });

  it("searches by username", () => {
    expect(searchFriends(friends, "@mailinh")).toEqual([
      friends[1],
    ]);
  });

  it("handles a null username", () => {
    expect(searchFriends(friends, "do minh")).toEqual([
      friends[2],
    ]);
  });

  it("returns no matches for an unknown keyword", () => {
    expect(searchFriends(friends, "xyz")).toEqual([]);
  });

  it("does not match all usernames for an @-only query", () => {
    expect(searchFriends(friends, "@")).toEqual([]);
  });
});

describe("sortByName", () => {
  it("preserves the default order", () => {
    expect(sortByName(friends, "default")).toEqual(friends);
  });

  it("sorts names in both directions without mutation", () => {
    const items = [
      { name: "B" },
      { name: "A" },
    ];

    expect(sortByName(items, "az")).toEqual([
      { name: "A" },
      { name: "B" },
    ]);

    expect(sortByName(items, "za")).toEqual([
      { name: "B" },
      { name: "A" },
    ]);

    expect(items[0].name).toBe("B");
  });
});

describe("paginate", () => {
  it("returns the correct page", () => {
    const result = paginate(friends, 2, 2);

    expect(result.items).toEqual([friends[2]]);
    expect(result.totalPages).toBe(2);
  });

  it("handles a page beyond the last page", () => {
    expect(paginate(friends, 100, 2).page).toBe(2);
  });

  it("handles an empty list", () => {
    expect(paginate([], 1)).toMatchObject({
      items: [],
      total: 0,
      page: 1,
      totalPages: 1,
    });
  });
});

describe("list query pipeline", () => {
  it("searches and sorts before pagination", () => {
    const searched = searchFriends(friends, "linh");
    const sorted = sortByName(searched, "az");
    const result = paginate(sorted, 1);

    expect(result.items).toEqual([friends[1]]);
    expect(result.total).toBe(1);
  });
});
