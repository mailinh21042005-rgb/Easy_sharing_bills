import { betterAuth } from "better-auth";
import { APIError } from "better-auth/api";
import { prismaAdapter } from "better-auth/adapters/prisma";
import { nextCookies } from "better-auth/next-js";
import { prisma } from "@/lib/prisma";

export const auth = betterAuth({
  database: prismaAdapter(prisma, {
    provider: "postgresql",
  }),

  user: {
    additionalFields: {
      hodem: {
        type: "string",
        required: false,
      },
      tenlot: {
        type: "string",
        required: false,
      },
      ten: {
        type: "string",
        required: false,
      },
      username: {
        type: "string",
        required: false,
      },
      dienthoai: {
        type: "string",
        required: false,
      },
      password_hash: {
        type: "string",
        required: false,
        input: false,
        returned: false,
        defaultValue: "managed-by-better-auth",
      },
      role_id: {
        type: "number",
        required: false,
        input: false,
        returned: false,
        defaultValue: 2,
      },
      is_active: {
        type: "boolean",
        required: false,
        input: false,
        returned: false,
        defaultValue: true,
      },
      avatar: {
        type: "string",
        required: false,
        input: false,
      },
      diaChi: {
        type: "string",
        required: false,
        input: false,
      },
      isDiaChiPublic: {
        type: "boolean",
        required: false,
        input: false,
        defaultValue: false,
      },
      soTaiKhoan: {
        type: "string",
        required: false,
        input: false,
      },
      isSoTaiKhoanPublic: {
        type: "boolean",
        required: false,
        input: false,
        defaultValue: false,
      },
      nganHang: {
        type: "string",
        required: false,
        input: false,
      },
      isNganHangPublic: {
        type: "boolean",
        required: false,
        input: false,
        defaultValue: false,
      },
    },
  },

  advanced: {
    database: {
      generateId: ({ model }) => {
        if (model === "user" || model === "User") {
          return false;
        }

        return crypto.randomUUID();
      },
    },
  },

  databaseHooks: {
    user: {
      create: {
        before: async (user, context) => {
          const truncate = (value: unknown, length: number) =>
            Array.from(typeof value === "string" ? value : "")
              .slice(0, length)
              .join("");

          const isOAuthCallback =
            context?.path?.startsWith("/callback/") ?? false;

          const oauthNameParts =
            isOAuthCallback && typeof user.name === "string"
              ? user.name.trim().split(/\s+/).filter(Boolean)
              : [];

          const hodem = isOAuthCallback
            ? truncate(
                oauthNameParts.slice(0, -1).join(" ") || "Chưa cập nhật",
                20,
              ).trim()
            : truncate(user.hodem, 20).trim();

          const tenlot = isOAuthCallback
            ? ""
            : truncate(user.tenlot, 20).trim();

          const ten = isOAuthCallback
            ? truncate(oauthNameParts.at(-1) || "User", 10).trim()
            : truncate(user.ten, 10).trim();

          const dienthoai = isOAuthCallback
            ? null
            : truncate(user.dienthoai, 10).replace(/\D/g, "");

          const hasValidPhone =
            typeof dienthoai === "string" &&
            /^\d{10}$/.test(dienthoai);

          if (
            !isOAuthCallback &&
            (!hodem || !tenlot || !ten || !hasValidPhone)
          ) {
            throw new APIError("BAD_REQUEST", {
              message: "Vui lòng nhập họ tên và số điện thoại hợp lệ.",
            });
          }

          let username = truncate(user.username, 50).trim();

          if (isOAuthCallback) {
            let existingUser;

            do {
              username = `github_${crypto
                .randomUUID()
                .replace(/-/g, "")
                .slice(0, 12)}`;

              existingUser = await prisma.user.findUnique({
                where: { username },
                select: { id: true },
              });
            } while (existingUser);
          } else {
            if (!username) {
              throw new APIError("BAD_REQUEST", {
                message: "Tên đăng nhập không được để trống.",
              });
            }

            const existingUser = await prisma.user.findUnique({
              where: { username },
              select: { id: true },
            });

            if (existingUser) {
              throw new APIError("BAD_REQUEST", {
                message: "Tên đăng nhập đã được sử dụng.",
              });
            }
          }

          const userRole = await prisma.role.upsert({
            where: { role_name: "User" },
            update: {},
            create: { role_name: "User" },
          });

          return {
            data: {
              ...user,
              hodem,
              tenlot,
              ten,
              username,
              dienthoai,
              name:
                typeof user.name === "string" && user.name.trim()
                  ? user.name.trim()
                  : [hodem, tenlot, ten].join(" "),
              password_hash:
                typeof user.password_hash === "string" &&
                user.password_hash
                  ? user.password_hash
                  : "managed-by-better-auth",
              role_id: userRole.id,
              avatar: user.image ?? null,
              is_active: true,
            },
          };
        },
      },
    },

    // Kiểm tra trạng thái tài khoản trước khi tạo session mới
    session: {
      create: {
        before: async (session) => {
          const user = await prisma.user.findUnique({
            where: {
              id: session.userId,
            },
            select: {
              is_active: true,
            },
          });

          if (!user || !user.is_active) {
            throw new APIError("FORBIDDEN", {
              message: "Tài khoản đã bị vô hiệu hóa.",
            });
          }

          return {
            data: session,
          };
        },
      },
    },
  },

  emailAndPassword: {
    enabled: true,
  },

  account: {
    accountLinking: {
      enabled: true,
      trustedProviders: ["github"],
    },
  },

  socialProviders: {
    github: {
      clientId: process.env.GITHUB_CLIENT_ID as string,
      clientSecret: process.env.GITHUB_CLIENT_SECRET as string,
    },
  },

  plugins: [nextCookies()],
});