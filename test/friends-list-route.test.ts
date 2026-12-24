import {
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from "vitest";

const { mockGetSession, mockFindMany } = vi.hoisted(() => ({
  mockGetSession: vi.fn(),
  mockFindMany: vi.fn(),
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
    friend: {
      findMany: mockFindMany,
    },
  },
}));

import { GET } from "../app/api/friends/[userId]/route";

const mockFriends = [
  {
    friend: {
      id: "friend-01",
      hodem: "Nguyễn",
      tenlot: "Văn",
      ten: "An",
      username: "an",
      avatar: null,
      image: null,
    },
  },
  {
    friend: {
      id: "friend-02",
      hodem: "Trần",
      tenlot: "Mai",
      ten: "Linh",
      username: "mailinh",
      avatar: null,
      image: null,
    },
  },
];

function request(
  query = "",
  userId = "user-01"
) {
  return GET(
    new Request(
      `http://localhost:3000/api/friends/${userId}${query}`
    ),
    {
      params: Promise.resolve({ userId }),
    }
  );
}

describe("Friends List API", () => {
  beforeEach(() => {
    vi.resetAllMocks();

    mockGetSession.mockResolvedValue({
      user: { id: "user-01" },
    });

    mockFindMany.mockResolvedValue(mockFriends);
  });

  it("returns the legacy array without query parameters", async () => {
    const response = await request();
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(Array.isArray(body)).toBe(true);
    expect(body).toHaveLength(2);
  });

  it("returns matching friends with pagination metadata", async () => {
    const response = await request(
      "?q=nguyen&sort=az&page=1"
    );

    const body = await response.json();

    expect(response.status).toBe(200);
    expect(body.items).toHaveLength(1);
    expect(body.items[0].name).toBe("Nguyễn Văn An");
    expect(body.total).toBe(1);
    expect(body.totalAvailable).toBe(2);
    expect(body.pageSize).toBe(12);
  });

  it("restricts the database query to accepted friends", async () => {
    await request("?page=1");

    expect(mockFindMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {
          user_id: "user-01",
          status: "ACCEPTED",
        },
      })
    );
  });

  it("returns 401 without an authenticated session", async () => {
    mockGetSession.mockResolvedValueOnce(null);

    const response = await request("?page=1");

    expect(response.status).toBe(401);
    expect(mockFindMany).not.toHaveBeenCalled();
  });

  it("returns 403 when accessing another user's list", async () => {
    const response = await request(
      "?page=1",
      "user-02"
    );

    expect(response.status).toBe(403);
    expect(mockFindMany).not.toHaveBeenCalled();
  });

  it.each([
    "?page=-1",
    "?page=0",
    "?page=1.5",
    "?page=abc",
    "?sort=random",
  ])("rejects invalid parameters: %s", async (query) => {
    const response = await request(query);

    expect(response.status).toBe(400);
    expect(mockFindMany).not.toHaveBeenCalled();
  });

  it("returns the second page of matching friends", async () => {
    mockFindMany.mockResolvedValue(
      Array.from({ length: 13 }, (_, index) => ({
        friend: {
          ...mockFriends[0].friend,
          id: `friend-${index + 1}`,
        },
      }))
    );

    const response = await request("?page=2");
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(body.total).toBe(13);
    expect(body.totalPages).toBe(2);
    expect(body.page).toBe(2);
    expect(body.items).toHaveLength(1);
    expect(body.items[0].id).toBe("friend-13");
  });

  it("clamps a requested page to the last page", async () => {
    const response = await request("?page=100");
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(body.page).toBe(1);
    expect(body.totalPages).toBe(1);
  });
});