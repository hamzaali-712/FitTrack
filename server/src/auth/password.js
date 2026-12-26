import bcrypt from "bcryptjs";
import argon2 from "argon2";

export const hashPassword = (password) => bcrypt.hash(password, 12);

export async function verifyPassword(hash, password) {
  // Existing Atlas accounts keep working; migrate eligible hashes on successful login.
  if (hash.startsWith("$argon2")) return argon2.verify(hash, password);
  if (bcrypt.truncates(password)) return false;
  return bcrypt.compare(password, hash);
}
