import type { FriendStatus, GroupRole } from '../generated/prisma/enums';

export type RoleRow = {
  role_name: string;
};

export type UserRow = {
  hodem: string;
  tenlot: string | null;
  ten: string;
  username: string;
  email: string;
  dienthoai: string | null; 
  password_hash: string;
  roleName: 'Admin' | 'User';
  avatar: string | null;
  diaChi: string | null;
  isDiaChiPublic: boolean;
  soTaiKhoan: string | null;
  isSoTaiKhoanPublic: boolean;
  nganHang: string | null;
  isNganHangPublic: boolean;
};

export type GroupRow = {
  name: string;
  creatorUsername: string;
  created_at: Date;
};

export type GroupMemberRow = {
  groupName: string;
  username: string;
  role: GroupRole;
  joined_at: Date;
  last_read_at: Date | null;
};

export type FriendRow = {
  username: string;
  friendUsername: string;
  status: FriendStatus;
  created_at: Date;
};

export type ChatMessageRow = {
  groupName: string;
  username: string;
  message: string;
  created_at: Date;
};

const now = new Date();
const ago = (days: number, hours = 0) =>
  new Date(now.getTime() - (days * 24 + hours) * 60 * 60 * 1000);

export const ROLES: RoleRow[] = [
  { role_name: 'Admin' },
  { role_name: 'User' },
];

export const USERS: UserRow[] = [
  {
    hodem: 'Nguyễn',
    tenlot: 'Quản',
    ten: 'Trị',
    username: 'admin',
    email: 'admin@easybills.vn',
    dienthoai: '0901000001',
    password_hash: 'hashed_admin_123456',
    roleName: 'Admin',
    avatar: null,
    diaChi: 'TP. Thủ Đức, TP.HCM',
    isDiaChiPublic: false,
    soTaiKhoan: null,
    isSoTaiKhoanPublic: false,
    nganHang: null,
    isNganHangPublic: false,
  },
  {
    hodem: 'Nguyễn',
    tenlot: 'Minh',
    ten: 'Anh',
    username: 'minhanh',
    email: 'minhanh@gmail.com',
    dienthoai: '0901234567',
    password_hash: 'hashed_123456',
    roleName: 'User',
    avatar: 'https://api.dicebear.com/9.x/avataaars/svg?seed=minhanh',
    diaChi: 'Quận 5, TP.HCM',
    isDiaChiPublic: true,
    soTaiKhoan: '190388881111',
    isSoTaiKhoanPublic: true,
    nganHang: 'Techcombank',
    isNganHangPublic: true,
  },
  {
    hodem: 'Trần',
    tenlot: 'Hoàng',
    ten: 'Nam',
    username: 'hoangnam',
    email: 'hoangnam@gmail.com',
    dienthoai: '0912345678',
    password_hash: 'hashed_123456',
    roleName: 'User',
    avatar: 'https://api.dicebear.com/9.x/avataaars/svg?seed=hoangnam',
    diaChi: 'Bình Thạnh, TP.HCM',
    isDiaChiPublic: false,
    soTaiKhoan: '012345678900',
    isSoTaiKhoanPublic: true,
    nganHang: 'Vietcombank',
    isNganHangPublic: true,
  },
  {
    hodem: 'Lê',
    tenlot: 'Thị Thu',
    ten: 'Hà',
    username: 'thuha',
    email: 'thuha@gmail.com',
    dienthoai: '0987654321',
    password_hash: 'hashed_123456',
    roleName: 'User',
    avatar: 'https://api.dicebear.com/9.x/avataaars/svg?seed=thuha',
    diaChi: 'Quận 5, TP.HCM',
    isDiaChiPublic: true,
    soTaiKhoan: '0987654321',
    isSoTaiKhoanPublic: true,
    nganHang: 'MB Bank',
    isNganHangPublic: true,
  },
  {
    hodem: 'Phạm',
    tenlot: null,
    ten: 'Khang',
    username: 'khangpham',
    email: 'khangpham@gmail.com',
    dienthoai: '0933445566',
    password_hash: 'hashed_123456',
    roleName: 'User',
    avatar: null,
    diaChi: null,
    isDiaChiPublic: false,
    soTaiKhoan: '668899001122',
    isSoTaiKhoanPublic: false,
    nganHang: 'ACB',
    isNganHangPublic: false,
  },
];

export const GROUPS: GroupRow[] = [
  { name: 'Phòng trọ 302', creatorUsername: 'minhanh', created_at: ago(30) },
  { name: 'Đi Đà Lạt cuối tuần', creatorUsername: 'hoangnam', created_at: ago(10) },
];

export const GROUP_MEMBERS: GroupMemberRow[] = [
  { groupName: 'Phòng trọ 302', username: 'minhanh', role: 'ADMIN', joined_at: ago(30), last_read_at: ago(0, 1) },
  { groupName: 'Phòng trọ 302', username: 'thuha', role: 'MEMBER', joined_at: ago(29), last_read_at: ago(0, 2) },
  { groupName: 'Phòng trọ 302', username: 'khangpham', role: 'MEMBER', joined_at: ago(28), last_read_at: null },

  { groupName: 'Đi Đà Lạt cuối tuần', username: 'hoangnam', role: 'ADMIN', joined_at: ago(10), last_read_at: ago(0, 3) },
  { groupName: 'Đi Đà Lạt cuối tuần', username: 'minhanh', role: 'MEMBER', joined_at: ago(9), last_read_at: ago(1) },
  { groupName: 'Đi Đà Lạt cuối tuần', username: 'thuha', role: 'MEMBER', joined_at: ago(9), last_read_at: ago(0, 5) },
];

export const FRIENDS: FriendRow[] = [
  { username: 'minhanh', friendUsername: 'thuha', status: 'ACCEPTED', created_at: ago(35) },
  { username: 'minhanh', friendUsername: 'hoangnam', status: 'ACCEPTED', created_at: ago(20) },
  { username: 'thuha', friendUsername: 'hoangnam', status: 'ACCEPTED', created_at: ago(15) },
  { username: 'khangpham', friendUsername: 'minhanh', status: 'PENDING', created_at: ago(2) },
  { username: 'hoangnam', friendUsername: 'khangpham', status: 'BLOCKED', created_at: ago(5) },
];

export const CHAT_MESSAGES: ChatMessageRow[] = [
  // Phòng trọ 302
  { groupName: 'Phòng trọ 302', username: 'minhanh', message: 'Tháng này tiền điện 480k, nước 120k nhé mọi người.', created_at: ago(2, 5) },
  { groupName: 'Phòng trọ 302', username: 'thuha', message: 'Ok chia 3 là mỗi người 200k đúng không? Để mình chuyển khoản qua Techcombank nha.', created_at: ago(2, 4) },
  { groupName: 'Phòng trọ 302', username: 'minhanh', message: 'Đúng rồi Hà ơi, mình nhận được tiền rồi nhé!', created_at: ago(2, 3) },
  { groupName: 'Phòng trọ 302', username: 'khangpham', message: 'Tối nay mình chuyển khoản bù luôn nha, nãy mới đi học về.', created_at: ago(0, 4) },

  { groupName: 'Đi Đà Lạt cuối tuần', username: 'hoangnam', message: 'Mình vừa cọc homestay 1tr5 cho cả nhóm rồi đó.', created_at: ago(3, 6) },
  { groupName: 'Đi Đà Lạt cuối tuần', username: 'minhanh', message: 'Tuyệt vời, lát lên bill chia đều 500k/người luôn đi Nam.', created_at: ago(3, 5) },
  { groupName: 'Đi Đà Lạt cuối tuần', username: 'thuha', message: 'Mình mới đi mua đồ ăn vặt trên xe hết 240k nữa nha!', created_at: ago(1, 2) },
];