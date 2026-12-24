# Easy Sharing Bills

Ứng dụng web hỗ trợ tạo tài khoản, quản lý bạn bè và nhóm, quét hóa đơn bằng AI, chia chi phí, theo dõi thanh toán và quản lý uy tín trong một giao diện thống nhất.

- **Repository:** https://github.com/mailinh21042005-rgb/Easy_sharing_bills
- **Môn học:** PHY10615 - Phát triển ứng dụng web
- **Nhóm:** Easy Sharing Bills

---

## 1. Thành viên

| Thành viên | Phụ trách chính |
|---|---|
| Linh | Cấu trúc dự án, Prisma, xác thực và hồ sơ |
| Nhi | Nhóm, thành viên, bạn bè và thông báo |
| Lam | Quét hóa đơn, chia tiền, thanh toán |
| Ánh | Giao diện chung, theme, lọc bạn bè, minigame và tổng hợp tính năng, cảnh báo lừa đảo khi uy tín người dùng quá thấp |


---

## 2. Tính năng chính

### Tài khoản và hồ sơ
- Đăng ký, đăng nhập, đăng xuất bằng email/mật khẩu.
- Đăng nhập bằng GitHub OAuth.
- Hoàn tất hồ sơ sau đăng ký.
- Cập nhật ảnh đại diện, ảnh bìa, thông tin cá nhân và dữ liệu thanh toán.
- Chuyển đổi các thông tin thanh toán giữa công khai và riêng tư.
- Xóa tài khoản sau khi xác nhận.

### Bạn bè và nhóm
- Tìm kiếm, gửi, chấp nhận hoặc từ chối lời mời kết bạn.
- Tạo nhóm, xem thành viên, thêm hoặc xóa thành viên.
- Phân quyền quản trị viên/thành viên trong nhóm.
- Xem và gửi tin nhắn nhóm.
- Đánh dấu tin nhắn nhóm đã đọc.

### Quét và chia hóa đơn
- Tải ảnh hóa đơn hoặc chụp trực tiếp trên thiết bị di động.
- Nén ảnh phía client trước khi gửi lên máy chủ.
- Dùng Gemini AI để trích xuất tên món, số lượng, đơn giá, thành tiền và tổng thanh toán.
- Thêm, sửa, xóa sản phẩm và thành viên tham gia.
- Chia tiền theo khẩu phần, hỗ trợ cả số thập phân.
- Áp dụng giảm giá/phụ phí ngoài hóa đơn và tính số tiền từng người phải trả.
- Lưu hóa đơn, chọn nhóm và đặt hạn thanh toán.
- Ghi nhận thanh toán và tự động cập nhật điểm uy tín.

### Thông báo và uy tín
- Nhận thông báo hóa đơn vừa được tạo.
- Nhắc trước hạn hoặc quá hạn thanh toán.
- Hiển thị cảnh báo liên quan đến điểm uy tín.
- Theo dõi điểm uy tín từ 0 đến 100 và trạng thái cảnh báo dưới ngưỡng.

### Dashboard và tiện ích
- Xem biểu đồ chi tiêu, đếm ngược ngày trả và vòng quay chọn món/người trả.
- Xem thời tiết theo tiện ích giao diện.
- Chuyển đổi theme sáng/tối.
- Quản trị người dùng, nhóm, hóa đơn và hoạt động hệ thống.
- Chơi Asteroid, Pacman hoặc Bốc bài.

---

## 3. Công nghệ sử dụng

| Nhóm | Công nghệ |
|---|---|
| Framework | Next.js 16.4 App Router, React 19, TypeScript |
| Giao diện | Tailwind CSS v4, Radix UI/shadcn-style, pulsoicon-react |
| Cơ sở dữ liệu | PostgreSQL, Prisma ORM 7 |
| Xác thực | Better Auth 1.7 |
| Validation | Zod 4 |
| AI OCR | Google Gemini API |
| Upload ảnh | Cloudinary |
| Real-time | Socket.IO Client |
| Kiểm thử | Vitest 5, React Testing Library, Playwright |

Phiên bản chính xác được khai báo trong `package.json`.

---

## 4. Cấu trúc thư mục

```text
Easy_sharing_bills/
├── app/
│   ├── api/
│   │   ├── auth/[...all]/    # Better Auth
│   │   ├── bills/            # Tạo hóa đơn và ghi nhận thanh toán
│   │   ├── friends/          # Lời mời và quan hệ bạn bè
│   │   ├── groups/           # Nhóm, thành viên, chat
│   │   ├── notifications/    # Thông báo hóa đơn và uy tín
│   │   ├── reputation/       # Điểm uy tín
│   │   └── scan-bill/        # Nhận diện hóa đơn bằng Gemini
│   ├── admin/                # Trang quản trị
│   ├── groups/               # Danh sách và chi tiết nhóm
│   ├── minigames/            # Asteroid, Pacman, Bốc bài
│   ├── notifications/        # Trung tâm thông báo
│   ├── profile/              # Hồ sơ người dùng
│   └── scan-bill/            # Giao diện quét và chia bill
├── components/               # Component giao diện dùng chung
├── lib/                      # Auth, Prisma, validation và nghiệp vụ
├── prisma/
│   ├── schema.prisma         # Mô hình dữ liệu
│   ├── migrations/           # Migration PostgreSQL
│   ├── seed.ts               # Điểm chạy seed
│   └── seed-data.ts          # Dữ liệu seed
├── public/                   # Tài nguyên tĩnh
├── src/components/           # Component hỗ trợ xác thực
├── test/                     # Unit test và Playwright E2E
├── proxy.ts                  # Bảo vệ route theo phiên đăng nhập
├── prisma.config.ts          # Cấu hình Prisma 7
└── playwright.config.ts      # Cấu hình kiểm thử trình duyệt
```

---

## 5. Mô hình dữ liệu chính

- `User`, `Role`: tài khoản, vai trò, hồ sơ và thông tin thanh toán.
- `Session`, `Account`, `Verification`: phiên đăng nhập và tài khoản OAuth của Better Auth.
- `Group`, `GroupMember`: nhóm chi tiêu và quyền thành viên.
- `Friend`: lời mời kết bạn với trạng thái `PENDING`, `ACCEPTED`, `BLOCKED`.
- `ChatMessage`: tin nhắn trong nhóm.
- `Bill`, `BillItem`, `BillParticipant`, `BillItemShare`: hóa đơn, món, người tham gia và tỷ lệ chia tiền.
- `Notification`: thông báo hóa đơn, nhắc hạn và thông tin liên quan.
- `ReputationAlert`: cảnh báo thay đổi điểm uy tín.

---

## 6. Yêu cầu môi trường

- Node.js tương thích Next.js 16.
- PostgreSQL.
- Google Gemini API Key để sử dụng tính năng quét hóa đơn.
- Cloudinary để tải ảnh đại diện và ảnh bìa.
- GitHub OAuth App nếu cần đăng nhập bằng GitHub.

---

## 7. Cài đặt và chạy dự án

### 7.1. Clone repository

```powershell
git clone https://github.com/mailinh21042005-rgb/Easy_sharing_bills.git
cd Easy_sharing_bills
npm ci
```

### 7.2. Tạo file môi trường

```powershell
Copy-Item .env.example .env
```

Cấu hình các biến cần thiết trong `.env`:

| Biến | Mục đích |
|---|---|
| `DATABASE_URL` | PostgreSQL URL dùng khi chạy ứng dụng |
| `DATABASE_URL_UNPOOLED` | PostgreSQL direct URL dùng cho migration |
| `BETTER_AUTH_SECRET` | Chuỗi bí mật mã hóa phiên đăng nhập |
| `BETTER_AUTH_URL` | URL ứng dụng, ví dụ `http://localhost:3000` |
| `GITHUB_CLIENT_ID` | GitHub OAuth client ID |
| `GITHUB_CLIENT_SECRET` | GitHub OAuth client secret |
| `GEMINI_API_KEY` | API key của Google Gemini |
| `CLOUDINARY_CLOUD_NAME` | Cloudinary cloud name |
| `CLOUDINARY_API_KEY` | Cloudinary API key |
| `CLOUDINARY_API_SECRET` | Cloudinary API secret |
| `NEXT_PUBLIC_API_URL` | Tùy chọn; để trống để dùng API cùng origin |
| `NEXT_PUBLIC_SOCKET_URL` | Tùy chọn; URL Socket.IO |
| `CRON_SECRET` | Tùy chọn; bảo vệ endpoint nhắc hạn hóa đơn |
| `E2E_DATABASE_URL` | Tùy chọn; PostgreSQL riêng cho Playwright |
| `REPUTATION_TEST_DATABASE_URL` | Tùy chọn; PostgreSQL riêng cho test uy tín |

Không commit `.env` hoặc khóa bí mật.

### 7.3. Khởi tạo database

```powershell
npx prisma migrate dev
npx prisma generate
npx prisma db seed
```

`npx prisma db seed` ghi dữ liệu mẫu và seed script có thể xóa dữ liệu trùng username/email trước khi tạo lại dữ liệu mẫu. Chỉ chạy bước này trong database development/test.

### 7.4. Chạy ứng dụng

```powershell
npm run dev
```

Mở `http://localhost:3000`.

---

## 8. Kiểm thử

Chạy kiểm tra tiêu chuẩn của dự án:

```powershell
npm run lint
npm run typecheck
npx vitest run
npm run build
```

Hoặc chạy script CI gồm lint, typecheck và unit test:

```powershell
npm run ci
```

Chạy Playwright E2E:

```powershell
npx playwright install chromium
npx playwright test
```

Playwright khởi động ứng dụng tại `http://127.0.0.1:3100`. Với test Better Auth, cấu hình `E2E_DATABASE_URL` trỏ tới database test riêng.

---

## 9. Route chính

| Route | Mô tả |
|---|---|
| `/` | Trang tổng quan, biểu đồ chi tiêu và tiện ích |
| `/login` | Đăng nhập; thêm `?mode=signup` để mở đăng ký |
| `/complete-profile` | Hoàn tất thông tin sau đăng nhập |
| `/profile` | Hồ sơ và cài đặt tài khoản |
| `/friends` | Danh sách bạn bè và tìm kiếm người dùng |
| `/groups` | Nhóm chi tiêu và quản lý thành viên |
| `/scan-bill` | Tải/quét hóa đơn và chia tiền |
| `/notifications` | Thông báo hóa đơn, uy tín và lời mời kết bạn |
| `/minigames` | Danh sách minigame |
| `/minigames/asteroids` | Chơi Asteroid |
| `/minigames/pacman` | Chơi Pacman |
| `/minigames/tealeaf` | Chơi Bốc bài |
| `/admin/dashboard` | Dashboard quản trị |
| `/admin/users` | Quản lý người dùng |
| `/admin/groups` | Quản lý nhóm |
| `/admin/bills` | Quản lý hóa đơn |

Các route trong `proxy.ts` được bảo vệ bằng cookie phiên; các trang `/admin/*` còn được kiểm tra quyền `Admin` ở layout.

---

## 10. Quy ước phát triển

- Sử dụng Next.js 16 App Router; không dùng Pages Router, `middleware.ts` hoặc `next/router`.
- Sử dụng `proxy.ts` cho middleware theo phiên bản hiện tại của dự án.
- Prisma 7 dùng generator `prisma-client` với thư mục output `generated/prisma`.
- URL database được cấu hình trong `prisma.config.ts`.
- Better Auth lấy phiên bằng `auth.api.getSession({ headers: await headers() })`.
- Route Handler và Server Action phải xác thực người dùng, validate Zod và giới hạn truy vấn theo `userId`.
- Sửa/xóa dữ liệu dùng điều kiện chứa `id` và `userId`.
- Không đặt khóa bí mật trong biến `NEXT_PUBLIC_*`.
- Không commit `.env`, không dùng `dangerouslySetInnerHTML` hoặc `$queryRawUnsafe`.

---

## 11. Quyết định kỹ thuật và đánh đổi

### 11.1. Trích xuất hóa đơn: Gemini API và nén ảnh phía client

Nhóm đã thử nghiệm Tesseract.js, Gemini API và cách kết hợp cả hai. Tesseract.js có thể chạy nhanh, ngoại tuyến nhưng nhận diện tiếng Việt, chữ mờ và các giá trị số như đơn giá chưa đủ chính xác. Trong phương án kết hợp, lỗi đọc số của Tesseract.js cũng không thể được khắc phục đáng tin cậy bằng cách để AI đoán lại. Vì vậy, nhóm chọn Gemini API để nhận diện trực tiếp bố cục và nội dung hóa đơn, đồng thời nén ảnh ở phía client để giảm dữ liệu gửi lên.

Đổi lại, tính năng cần kết nối mạng, có thể gặp lỗi khi dịch vụ quá tải (như lỗi 503), và hóa đơn được gửi tới dịch vụ AI bên ngoài. Khóa API được lưu trong biến môi trường phía máy chủ, không đưa vào mã nguồn hoặc biến `NEXT_PUBLIC_*`; hệ thống có thể chuyển model khi gặp lỗi 503 và cho phép người dùng kiểm tra, chỉnh sửa kết quả thủ công. Việc bảo vệ khóa không loại bỏ rủi ro riêng tư của dữ liệu hóa đơn, nên người dùng cần cân nhắc thông tin tải lên.

### 11.2. Cơ sở dữ liệu: Neon PostgreSQL và Prisma ORM

Nhóm chuyển từ Azure sang Neon PostgreSQL để đơn giản hóa cấu hình, khởi tạo nhanh và hạn chế nguy cơ phát sinh chi phí ngoài dự kiến. Kết hợp Prisma ORM giúp quản lý schema, migration và kiểu dữ liệu TypeScript. Đánh đổi là giới hạn dung lượng của gói dịch vụ và ít công cụ quản trị chuyên sâu hơn Azure.

### 11.3. Xác thực: Better Auth

Nhóm chọn Better Auth thay vì tự xây dựng toàn bộ luồng xác thực. Thư viện tích hợp dữ liệu người dùng và phiên đăng nhập với cơ sở dữ liệu chính, giảm thời gian phát triển và cung cấp các cơ chế bảo mật có sẵn. Đổi lại, ứng dụng cần tuân theo cấu trúc bảng và luồng xử lý của Better Auth.

### 11.4. Chat nhóm và thông báo: SSE kết hợp polling

Chat nhóm sử dụng Server-Sent Events (SSE) trong Next.js API Route để đẩy sự kiện tới client, kết hợp API POST riêng để gửi tin nhắn và polling định kỳ để cập nhật trạng thái. Mốc đã đọc (`last_read_at`) được lưu trong cơ sở dữ liệu để đồng bộ trạng thái chưa đọc giữa các thiết bị. Cách triển khai này tránh phải vận hành một server Socket.IO riêng, phù hợp với kiến trúc triển khai trên Vercel và cho phép ngắt luồng khi thành viên bị xóa khỏi nhóm.

Đánh đổi là SSE chỉ truyền dữ liệu một chiều, cần heartbeat để duy trì kết nối và polling có thể tạo độ trễ nhỏ cho thông báo.
