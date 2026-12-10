// MODEL: tài khoản người dùng và phiên đăng nhập
// Mật khẩu chỉ lưu dạng băm "sha256:<băm của email:mật khẩu>" (xem auth.controller.ts).
import { get, notifyChange, set } from "./storage";

export type Role = "customer" | "staff";
export type User = {
  name: string; email: string; phone: string; address: string; cardLast4: string;
  password: string; role: Role; active?: boolean; admin?: boolean;
};

export const STAFF: User = {
  name: "Peter Pham", email: "peter@gmail.com", phone: "0977 535 103",
  address: "PrivateHire Cars, London", cardLast4: "", role: "staff", admin: true, active: true,
  // Mật khẩu demo: Admin1234
  password: "sha256:1550bb0f9a8980cc64962785f6178578b7fdcd1a92e94f9dc46a43d1473fc347",
};

const SESSION = "ph2_session";

const storedUsers = () => get<User[]>("ph2_users", []);
export const saveUsers = (u: User[]) => set("ph2_users", u);
export const addUser = (u: User) => saveUsers([...storedUsers(), u]);

export const allUsers = (): User[] => [STAFF, ...storedUsers()];
export const staffUsers = (): User[] => storedUsers().filter((u) => u.role === "staff");
export const findUser = (email: string) => allUsers().find((u) => u.email === email.trim().toLowerCase());
export const updateUser = (email: string, patch: Partial<Omit<User, "role" | "email">>) =>
  saveUsers(storedUsers().map((u) => (u.email === email ? { ...u, ...patch } : u)));

export const sessionEmail = () => localStorage.getItem(SESSION);
export function setSession(email: string) {
  localStorage.setItem(SESSION, email);
  notifyChange();
}
export function clearSession() {
  localStorage.removeItem(SESSION);
  notifyChange();
}
