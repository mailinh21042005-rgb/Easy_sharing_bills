export function normalizeSearchText(value: string): string {
  return value
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d")
    .trim()
    .replace(/\s+/g, " ");
}

type SearchableFriend = {
  name: string;
  username?: string | null;
};

// search logic
export function searchFriends<T extends SearchableFriend>(
  friends: T[],
  query: string
): T[] {
  const keyword = normalizeSearchText(query);

  if (!keyword) return friends;

  const usernameKeyword = keyword.replace(/^@/, "");

  return friends.filter((friend) => {
    const name = normalizeSearchText(friend.name);

    const username = normalizeSearchText(
      friend.username ?? ""
    );

    return (
      name.includes(keyword) ||
      (
        usernameKeyword.length > 0 &&
        username.includes(usernameKeyword)
      )
    );
  });
}

// sorting logic
export type SortOrder = "default" | "az" | "za";

export function sortByName<T extends { name: string }>(
  items: T[],
  sort: SortOrder
): T[] {
  if (sort === "default") return items;

  return [...items].sort((a, b) => {
    const comparison = a.name.localeCompare(b.name, "vi");

    return sort === "az" ? comparison : -comparison;
  });
}

// logic phân trang
export function paginate<T>(
  items: T[],
  requestedPage: number,
  pageSize = 12
) {
  const total = items.length;

  const totalPages = Math.max(
    1,
    Math.ceil(total / pageSize)
  );

  const page = Math.min(
    Math.max(1, requestedPage),
    totalPages
  );

  const start = (page - 1) * pageSize;

  return {
    items: items.slice(start, start + pageSize),
    total,
    page,
    pageSize,
    totalPages,
  };
}

export type GroupRoleFilter = "all" | "admin" | "member";

type SearchableGroup = {
  name: string;
  role: "ADMIN" | "MEMBER";
};

export function searchAndFilterGroups<T extends SearchableGroup>(
  groups: T[],
  query: string,
  role: GroupRoleFilter
): T[] {
  const keyword = normalizeSearchText(query);

  return groups.filter((group) => {
    const matchesName =
      !keyword ||
      normalizeSearchText(group.name).includes(keyword);

    const matchesRole =
      role === "all" ||
      group.role === role.toUpperCase();

    return matchesName && matchesRole;
  });
}