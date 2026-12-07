Easy Sharing Bills

(Easy Sharing Bills) là ứng dụng web hỗ trợ ghi nhận, quản lý và chia hóa đơn chi tiêu theo nhóm. Người dùng có thể tạo tài khoản, cập nhật hồ sơ, kết bạn, quản lý nhóm, quét hóa đơn bằng AI và theo dõi thông báo trong một giao diện nhất quán.

- **Repository:** https://github.com/mailinh21042005-rgb/Easy_sharing_bills
- **Môn học:** Phát triển ứng dụng web (PHY10615)
- **Nhóm:** Easy Sharing Bills

---

## 1. Thành viên và phân công

| Thành viên | Phụ trách chính |
|---|---|
| Linh | Cấu trúc dự án, cơ sở dữ liệu Prisma, xác thực Better Auth, trang hồ sơ |
| Nhi | Nhóm, thành viên nhóm, thông báo và tương tác kết bạn |
| Lam | Quét hóa đơn, chia tiền, thanh toán và giao diện mobile |
| Ánh | Giao diện chung, theme, minigame và tổng hợp tính năng |

> Bảng phân công có thể điều chỉnh theo commit và phạm vi công việc thực tế của từng thành viên.

---

## 2. Tính năng chính

### Xác thực và hồ sơ
- Đăng ký, đăng nhập và đăng xuất bằng email/mật khẩu.
- Đăng nhập bằng GitHub OAuth.
- Hoàn tất hồ sơ, đổi thông tin cá nhân và ảnh đại diện.
- Cập nhật ảnh bìa và thông tin thanh toán công khai hoặc riêng tư.
- Xóa tài khoản sau khi xác nhận.

### Nhóm và bạn bè
- Tạo và quản lý nhóm chi tiêu.
- Xem thành viên, tin nhắn và hóa đơn trong nhóm.
- Gửi, chấp nhận hoặc từ chối lời mời kết bạn.
- Nhận thông báo và đánh dấu tin nhắn nhóm đã đọc.
- Nhận trạng thái tin nhắn mới theo thời gian thực bằng Socket.IO.

### Quét và chia hóa đơn
- Tải ảnh hóa đơn hoặc chụp trực tiếp bằng điện thoại.
- Nén ảnh trước khi gửi để tối ưu dung lượng.
- Gemini API trích xuất tên món, số lượng, đơn giá và tổng thanh toán bằng JSON có cấu trúc.
- Chỉnh sửa danh sách món, thêm người tham gia và phân chia phần tiền.
- Tính tổng riêng, tổng hóa đơn và số tiền mỗi người phải trả.

### Dashboard và tiện ích
- Xem tổng quan số dư ròng, khoản cần thu và khoản cần trả.
- Xem thống kê người dùng, nhóm, tin nhắn và quan hệ bạn bè dành cho tài khoản quản trị.
- Chuyển đổi giao diện sáng/tối.
- Sử dụng ba minigame: Asteroid, Pacman và Bốc bài.

---

## 3. Công nghệ

| Nhóm | Công nghệ |
|---|---|
| Framework | Next.js 16.4 (App Router), React 19, TypeScript |
| Giao diện | Tailwind CSS 4, Radix UI/shadcn-style components, Lucide/Pulsoicon |
| Cơ sở dữ liệu | PostgreSQL, Prisma ORM 7 |
| Xác thực | Better Auth 1.7 |
| Validation | Zod |
| AI OCR | Google Gemini API |
| Real-time | Socket.IO Client |
| Upload ảnh | Cloudinary |
| Kiểm thử | Vitest, React Testing Library, Playwright |

Phiên bản chính xác được ghi trong `package.json`.

---

## 4. Cấu trúc thư mục

```text
Easy_sharing_bills/
├── app/
│   ├── api/
│   │   ├── auth/[...all]/    # Better Auth API
│   │   └── scan-bill/        # Nhận ảnh và gọi Gemini OCR
│   ├── dashboard/            # Dashboard quản trị
│   ├── groups/               # Quản lý nhóm
│   ├── login/                # Đăng nhập và đăng ký
│   ├── minigames/            # Asteroid, Pacman, Bốc bài
│   ├── notifications/        # Thông báo kết bạn
│   ├── profile/              # Hồ sơ và cài đặt tài khoản
│   └── scan-bill/            # Quét và chia hóa đơn
├── components/               # Component giao diện dùng chung
├── lib/                      # Better Auth, Prisma, validation, Socket.IO
├── prisma/
│   ├── schema.prisma         # Dữ liệu người dùng, nhóm, hóa đơn, chat
│   ├── migrations/           # Lịch sử migration PostgreSQL
│   └── seed.ts               # Dữ liệu khởi tạo
├── public/                   # Tài nguyên tĩnh và hình minigame
├── src/components/           # Component đặc thù cho xác thực
├── test/                     # Unit test và Playwright E2E
├── proxy.ts                  # Bảo vệ route cần đăng nhập
└── playwright.config.ts      # Cấu hình kiểm thử trình duyệt
```

---

## 5. Mô hình dữ liệu chính

- `User`, `Role`: tài khoản, vai trò, thông tin hồ sơ và tài khoản ngân hàng.
- `Group`, `GroupMember`: nhóm chi tiêu và quyền thành viên.
- `Friend`: trạng thái lời mời kết bạn (`PENDING`, `ACCEPTED`, `BLOCKED`).
- `ChatMessage`: tin nhắn trong nhóm.
- `Bill`, `BillItem`, `BillParticipant`, `BillItemShare`: hóa đơn, món hàng, người tham gia và phần tiền từng món.
- `Session`, `Account`, `Verification`: dữ liệu phiên đăng nhập và OAuth của Better Auth.

---

## 6. Yêu cầu môi trường

- Node.js 24 trở lên.
- PostgreSQL.
- Tài khoản Google AI Studio với Gemini API Key.
- Tài khoản Cloudinary để tải ảnh hồ sơ và ảnh bìa.
- GitHub OAuth App nếu cần đăng nhập bằng GitHub.

---

## 7. Cài đặt và chạy local

### 7.1. Clone và cài dependencies

```powershell
git clone https://github.com/mailinh21042005-rgb/Easy_sharing_bills.git
cd Easy_sharing_bills
npm ci
```

### 7.2. Tạo file môi trường

```powershell
Copy-Item .env.example .env
```

Cấu hình các biến trong `.env`:

| Biến | Mục đích |
|---|---|
| `DATABASE_URL` | PostgreSQL pooled URL dùng khi chạy ứng dụng |
| `DATABASE_URL_UNPOOLED` | PostgreSQL direct URL dùng cho Prisma migration |
| `BETTER_AUTH_SECRET` | Bí mật mã hóa phiên đăng nhập |
| `BETTER_AUTH_URL` | URL ứng dụng, local thường là `http://localhost:3000` |
| `GITHUB_CLIENT_ID` | GitHub OAuth client ID |
| `GITHUB_CLIENT_SECRET` | GitHub OAuth client secret |
| `GEMINI_API_KEY` | API key dùng tính năng quét hóa đơn |
| `CLOUDINARY_CLOUD_NAME` | Tên Cloudinary cloud |
| `CLOUDINARY_API_KEY` | Cloudinary API key |
| `CLOUDINARY_API_SECRET` | Cloudinary API secret |
| `NEXT_PUBLIC_API_URL` | *(Tùy chọn)* API origin bên ngoài |
| `NEXT_PUBLIC_SOCKET_URL` | *(Tùy chọn)* URL Socket.IO |
| `E2E_DATABASE_URL` | *(Tùy chọn)* PostgreSQL database riêng cho Playwright |

Không commit file `.env` hoặc các khóa bí mật.

### 7.3. Khởi tạo database

```powershell
npx prisma migrate dev
npx prisma db seed
npx prisma generate
```

Nếu database đã được migration và seed trước đó, có thể bỏ bước seed để tránh ghi đè dữ liệu.

### 7.4. Chạy ứng dụng

```powershell
npm run dev
```

Mở `http://localhost:3000`.

---

## 8. Kiểm thử

```powershell
npm run lint
npm run typecheck
npm test
npm run build
```

Chạy Playwright E2E:

```powershell
npx playwright install chromium
npx playwright test
```

Các test E2E Better Auth cần `E2E_DATABASE_URL` trỏ tới database test riêng. Playwright tự chạy ứng dụng tại `http://127.0.0.1:3100`.

---

## 9. Route chính

| Route | Mô tả |
|---|---|
| `/` | Trang tổng quan và thao tác chia tiền |
| `/login` | Đăng nhập; thêm `?mode=signup` để mở đăng ký |
| `/complete-profile` | Hoàn tất thông tin sau đăng nhập |
| `/profile` | Xem và chỉnh sửa hồ sơ |
| `/groups` | Danh sách và quản lý nhóm |
| `/scan-bill` | Tải/quét hóa đơn và chia tiền |
| `/notifications` | Lời mời kết bạn và thông báo |
| `/dashboard` | Tổng quan dành cho tài khoản Admin |
| `/minigames` | Danh sách minigame |
| `/minigames/asteroids` | Trò chơi Asteroid |
| `/minigames/pacman` | Trò chơi Pacman |
| `/minigames/tealeaf` | Bốc bài |

Các route hồ sơ, nhóm, thông báo, quét hóa đơn và minigame được bảo vệ bằng `proxy.ts`.

---

## 10. Quy ước phát triển

- Next.js 16 App Router, không sử dụng Pages Router hoặc `middleware.ts`.
- Prisma 7 giữ generator `prisma-client` với output `generated/prisma`.
- Better Auth được lấy phiên bằng `auth.api.getSession({ headers: await headers() })`.
- Route Handler và Server Action cần xác thực người dùng trước khi truy vấn dữ liệu.
- Không commit bí mật hoặc đặt khóa bí mật vào biến `NEXT_PUBLIC_*`.
- Không dùng `dangerouslySetInnerHTML` hoặc truy vấn SQL không an toàn.
