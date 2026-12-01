import { AdminRole, PrismaClient } from '@prisma/client';
import * as bcrypt from 'bcrypt';

const prisma = new PrismaClient();

/**
 * Script khởi tạo / cập nhật tài khoản Quản trị viên (SUPER_ADMIN) và vô hiệu hóa tài khoản không sử dụng.
 * Không lưu mật khẩu cứng trong mã nguồn — truyền mật khẩu qua biến môi trường ADMIN_PASSWORD.
 *
 * Cách chạy trên local hoặc VPS:
 *   ADMIN_PASSWORD="<mat_khau>" npx ts-node prisma/manage-admins.ts
 */
async function main() {
  const password = (process.env.ADMIN_PASSWORD || '').trim();
  if (password.length < 8) {
    throw new Error('Vui lòng truyền biến môi trường ADMIN_PASSWORD (tối thiểu 8 ký tự).');
  }

  const passwordHash = await bcrypt.hash(password, 10);

  const superAdmins = [
    { username: 'ntthao.ttpvhcc2026', fullName: 'Quản trị viên (NT Thảo)' },
    { username: 'ntnhan.ttpvhcc2026', fullName: 'Quản trị viên (NT Nhân)' },
  ];

  for (const acc of superAdmins) {
    await prisma.admin.upsert({
      where: { username: acc.username },
      update: {
        passwordHash,
        fullName: acc.fullName,
        role: AdminRole.SUPER_ADMIN,
        isActive: true,
      },
      create: {
        username: acc.username,
        passwordHash,
        fullName: acc.fullName,
        role: AdminRole.SUPER_ADMIN,
        isActive: true,
      },
    });
    console.log(`[OK] Đã tạo/cập nhật tài khoản SUPER_ADMIN: ${acc.username}`);
  }

  // Khóa mềm tài khoản editor & reviewer (giữ nguyên lịch sử bài viết / audit log)
  const disabled = await prisma.admin.updateMany({
    where: { username: { in: ['editor', 'reviewer'] } },
    data: { isActive: false },
  });
  console.log(`[OK] Đã khóa ${disabled.count} tài khoản không sử dụng (editor, reviewer).`);
}

main()
  .catch((err) => {
    console.error('[ERROR]', err?.message || err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
