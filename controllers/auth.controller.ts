// CONTROLLER: đăng ký, đăng nhập, đổi mật khẩu, quản lý tài khoản
import "./seed";
import { addUser, clearSession, findUser, sessionEmail, setSession, updateUser, type User } from "@/models/user.model";
import { HASHED, hashPassword } from "@/lib/format";

export { allUsers, findUser, staffUsers, updateUser } from "@/models/user.model";

export const PASSWORD_MIN = 8;
const EMAIL_PROVIDERS = /^[^\s@]+@(gmail|icloud|outlook|hotmail|yahoo)\.com$/;

function checkPassword(password: string) {
  if (password.length < PASSWORD_MIN) throw new Error(`Password needs at least ${PASSWORD_MIN} characters.`);
}

// Dữ liệu cũ (trước khi băm) vẫn đăng nhập được, rồi được băm lại ngay
const matches = (u: User, password: string) =>
  u.password.startsWith(HASHED) ? u.password === hashPassword(u.email, password) : u.password === password;

export const userExists = (email: string) => !!findUser(email);

export function register(u: Omit<User, "role" | "active" | "admin">): User {
  const email = u.email.trim().toLowerCase();
  if (!EMAIL_PROVIDERS.test(email)) throw new Error("Please use a Gmail, iCloud, Outlook, Hotmail or Yahoo address.");
  if (findUser(email)) throw new Error("Email already registered");
  checkPassword(u.password);
  const user: User = { ...u, email, password: hashPassword(email, u.password), role: "customer" };
  addUser(user);
  return user;
}

export function createStaff(u: { name: string; email: string; phone: string; password: string }): User {
  const email = u.email.trim().toLowerCase();
  if (!u.name.trim() || !u.phone.trim()) throw new Error("Name and phone are required.");
  if (!/^\S+@\S+\.\S+$/.test(email)) throw new Error("Please enter a valid email address.");
  checkPassword(u.password);
  if (findUser(email)) throw new Error("Email already registered");
  const user: User = {
    name: u.name.trim(), email, phone: u.phone.trim(), address: "PrivateHire Cars, London",
    cardLast4: "", password: hashPassword(email, u.password), role: "staff", active: true,
  };
  addUser(user);
  return user;
}

export function login(email: string, password: string): User {
  const user = findUser(email);
  if (!user || !matches(user, password)) throw new Error("Invalid email or password");
  if (user.active === false) throw new Error("This account has been deactivated. Please contact an administrator.");
  if (!user.password.startsWith(HASHED)) updateUser(user.email, { password: hashPassword(user.email, password) });
  setSession(user.email);
  return user;
}

export function changePassword(email: string, current: string, next: string) {
  const user = findUser(email);
  if (!user || !matches(user, current)) throw new Error("Your current password is not correct.");
  checkPassword(next);
  if (next === current) throw new Error("The new password must be different from the current one.");
  updateUser(user.email, { password: hashPassword(user.email, next) });
}

// Mật khẩu tạm khi Call Centre tạo tài khoản hộ khách (đủ độ dài tối thiểu)
const TEMP_CHARS = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
export const tempPassword = () => Array.from({ length: 10 }, () => TEMP_CHARS[Math.floor(Math.random() * TEMP_CHARS.length)]).join("");

export const logout = clearSession;

export function currentUser(): User | null {
  const e = sessionEmail();
  const u = e ? findUser(e) : undefined;
  return u && u.active !== false ? u : null;
}
