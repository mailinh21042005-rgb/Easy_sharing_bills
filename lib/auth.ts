import { betterAuth } from "better-auth";
import { APIError } from "better-auth/api";
import { prismaAdapter } from
  "better-auth/adapters/prisma";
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
        required: true,
      },
      tenlot: {
        type: "string",
        required: true,
      },
      ten: {
        type: "string",
        required: true,
      },
      username: {
        type: "string",
        required: true,
      },
      dienthoai: {
        type: "string",
        required: true,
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
        before: async (user) => {
          const truncate = (value: unknown, length: number) =>
            Array.from(typeof value === "string" ? value : "")
              .slice(0, length)
              .join("");
          const hodem = truncate(user.hodem, 20).trim();
          const tenlot = truncate(user.tenlot, 20).trim();
          const ten = truncate(user.ten, 10).trim();
          const dienthoai = truncate(user.dienthoai, 10).replace(/\D/g, "");
          if (!hodem || !tenlot || !ten || dienthoai.length !== 10) {
            throw new APIError("BAD_REQUEST", {
              message: "Vui lòng nhập họ tên và số điện thoại hợp lệ.",
            });
          }

          const username = truncate(user.username, 50).trim();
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
                typeof user.password_hash === "string" && user.password_hash
                  ? user.password_hash
                  : "managed-by-better-auth",
              role_id: userRole.id,
              avatar: user.image ?? null,
            },
          };
        },
      },
    },
  },
  emailAndPassword: { enabled: true },
  plugins: [nextCookies()],
});