# Báo cáo rà soát bảo mật

Ngày rà soát: 2026-12-05

## Phát hiện

| # | Mức độ | Tệp | Dòng | Vấn đề | Độ tin cậy |
|---|---|---|---|---|---|
| 1 | 🟡 MEDIUM | `app/dashboard/page.tsx` | 8-20 | Trang dashboard truy vấn và trả dữ liệu tổng quan toàn hệ thống mà không kiểm tra session. Người chưa đăng nhập có thể xem số lượng user, nhóm, tin nhắn, trạng thái bạn bè và thông tin nhóm. | 9/10 |

## Bối cảnh và giới hạn

- Helper `requireUser()` có trong `lib/dal.ts:7-17`, nhưng không tìm thấy nơi gọi helper này.
- Route Handler hiện có là handler của Better Auth. Các API backend khác không có trong repository này nên không thể xác minh chúng có kiểm tra session hoặc giới hạn dữ liệu theo `userId` hay không.
- Một số client gửi ID lấy từ `localStorage`; điều đó tự nó chưa chứng minh có IDOR. Cần kiểm tra backend nhận các request này để xác định quyền truy cập.

## Hướng xử lý

Yêu cầu session hợp lệ và quyền phù hợp trước khi chạy truy vấn tại dashboard. Nếu dashboard chỉ dành cho quản trị viên, cần kiểm tra role; nếu dữ liệu cần riêng tư theo người dùng, cần giới hạn truy vấn theo `userId` lấy từ session.
