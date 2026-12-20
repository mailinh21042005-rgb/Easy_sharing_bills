import {
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from "vitest";

const { mockGetSession, mockFindMany, mockGroupBy } = vi.hoisted(() => ({
  mockGetSession: vi.fn(),
  mockFindMany: vi.fn(),
  mockGroupBy: vi.fn(),
}));

vi.mock("@/lib/auth", () => ({
  auth: {
    api: {
      getSession: mockGetSession,
    },
  },
}));

vi.mock("@/lib/prisma", () => ({
  prisma: {
    groupMember: {
      findMany: mockFindMany,
    },
    bill: {
      groupBy: mockGroupBy,
    },
  },
}));

import { GET } from "../app/api/users/[userId]/groups/route";

const mockMemberships = [
  {
    role: "ADMIN",
    last_read_at: null,
    group: {
      id: 1,
      name: "Đồ án Web",
      members: [],
      messages: [
        {
          user_id: "user-02",
          created_at: new Date("2026-12-15"),
        },
      ],
    },
  },
  {
    role: "MEMBER",
    last_read_at: null,
    group: {
      id: 2,
      name: "Học Web",
      members: [],
      messages: [],
    },
  },
  {
    role: "ADMIN",
    last_read_at: null,
    group: {
      id: 3,
      name: "Du lịch",
      members: [],
      messages: [],
    },
  },
];

function request(
  query = "",
  userId = "user-01"
) {
  return GET(
    new Request(
      `http://localhost:3000/api/users/${userId}/groups${query}`
    ),
    {
      params: Promise.resolve({ userId }),
    }
  );
}

describe("Groups List API", () => {
  beforeEach(() => {
    vi.resetAllMocks();

    mockGetSession.mockResolvedValue({
      user: { id: "user-01" },
    });

    mockFindMany.mockResolvedValue(mockMemberships);
    mockGroupBy.mockResolvedValue([]);
  });

  it("returns the legacy array without query parameters", async () => {
    const response = await request();
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(Array.isArray(body)).toBe(true);
    expect(body).toHaveLength(3);
  });

  it("searches group names without accents", async () => {
    const response = await request("?q=do an&page=1");
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(body.items).toHaveLength(1);
    expect(body.items[0].name).toBe("Đồ án Web");
  });

  it("filters groups by admin role", async () => {
    const response = await request("?role=admin");
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(body.total).toBe(2);
    expect(body.totalAvailable).toBe(3);

    expect(
      body.items.every(
        (group: { role: string }) =>
          group.role === "ADMIN"
      )
    ).toBe(true);
  });

  it("combines search and role filters", async () => {
    const response = await request(
      "?q=web&role=member&page=1"
    );

    const body = await response.json();

    expect(body.items).toHaveLength(1);
    expect(body.items[0].id).toBe(2);
  });

  it("preserves unread message status", async () => {
    const response = await request("?q=do an");
    const body = await response.json();

    expect(body.items[0].hasUnread).toBe(true);
  });

  it("restricts queries to the authenticated user", async () => {
    await request("?page=1");

    expect(mockFindMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {
          user_id: "user-01",
        },
      })
    );
  });

  it("returns 401 without authentication", async () => {
    mockGetSession.mockResolvedValueOnce(null);

    const response = await request("?page=1");

    expect(response.status).toBe(401);
    expect(mockFindMany).not.toHaveBeenCalled();
  });

  it("returns 403 for another user's groups", async () => {
    const response = await request(
      "?page=1",
      "user-02"
    );

    expect(response.status).toBe(403);
    expect(mockFindMany).not.toHaveBeenCalled();
  });

  it.each([
    "?role=random",
    "?page=-1",
    "?sort=unknown",
  ])("rejects invalid query: %s", async (query) => {
    const response = await request(query);

    expect(response.status).toBe(400);
    expect(mockFindMany).not.toHaveBeenCalled();
  });

  it("searches, filters and sorts before pagination", async () => {
    const matchingGroups = Array.from(
      { length: 13 },
      (_, index) => ({
        ...mockMemberships[0],
        group: {
          ...mockMemberships[0].group,
          id: index + 1,
          name: `Nhóm Web ${String(index + 1).padStart(2, "0")}`,
        },
      })
    ).reverse();

    mockFindMany.mockResolvedValue([
      ...matchingGroups,
      mockMemberships[1],
      mockMemberships[2],
    ]);

    const response = await request(
      "?q=web&role=admin&sort=az&page=2"
    );

    const body = await response.json();

    expect(response.status).toBe(200);
    expect(body.totalAvailable).toBe(15);
    expect(body.total).toBe(13);
    expect(body.totalPages).toBe(2);
    expect(body.page).toBe(2);
    expect(body.items).toHaveLength(1);
    expect(body.items[0].id).toBe(13);
  });
});