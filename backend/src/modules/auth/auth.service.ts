import argon2 from "argon2";
import crypto from "crypto";
import jwt from "jsonwebtoken";
import { env } from "../../config/env";
import { AppError } from "../../utils";
import { authRepository } from "./auth.repository";

const hashToken = (token: string) => crypto.createHash("sha256").update(token).digest("hex");
function makeAccessToken(user: { userid: number; role: string; email: string }) {
  return jwt.sign(
    { role: user.role, email: user.email, typ: "access" },
    env.JWT_ACCESS_SECRET,
    { subject: String(user.userid), expiresIn: env.JWT_ACCESS_EXPIRES_IN as jwt.SignOptions["expiresIn"] }
  );
}
async function issueRefresh(userId: number) {
  const token = crypto.randomBytes(48).toString("base64url");
  const expiresAt = new Date(Date.now() + env.REFRESH_TOKEN_DAYS * 86400000);
  await authRepository.storeRefresh(userId, hashToken(token), expiresAt);
  return token;
}
function publicUser(user: any) {
  const { password_hash, ...safe } = user;
  return safe;
}
export const authService = {
  async register(input: {
    firstname: string;
    lastname: string;
    phone: string;
    email: string;
    password: string;
    department?: string;
    batch?: string;
  }) {
    if (await authRepository.findByEmail(input.email)) throw new AppError(400, "Email is already registered");
    const passwordHash = await argon2.hash(input.password, { type: argon2.argon2id, memoryCost: 19456, timeCost: 2, parallelism: 1 });
    const user = await authRepository.create({ ...input, passwordHash });
    const accessToken = makeAccessToken(user);
    const refreshToken = await issueRefresh(user.userid);
    return { user: publicUser(user), accessToken, refreshToken };
  },
  async login(email: string, password: string) {
    const user = await authRepository.findByEmail(email);
    if (!user?.password_hash || !(await argon2.verify(user.password_hash, password))) {
      throw new AppError(401, "Invalid email or password");
    }
    try {
      await authRepository.ensureStudentProfile(user);
    } catch (error) {
      console.error("Failed to sync student profile on login:", error);
    }
    return { user: publicUser(user), accessToken: makeAccessToken(user), refreshToken: await issueRefresh(user.userid) };
  },
  async refresh(token: string) {
    const consumed = await authRepository.consumeRefresh(hashToken(token));
    if (!consumed) throw new AppError(401, "Invalid, expired, or already-used refresh token");
    const user = await authRepository.findPublicById(consumed.userid) as any;
    if (!user) throw new AppError(401, "User no longer exists");
    return { user, accessToken: makeAccessToken(user), refreshToken: await issueRefresh(user.userid) };
  },
  async me(userId: number) {
    const user = await authRepository.findPublicById(userId);
    if (!user) throw new AppError(404, "User not found");
    return user;
  }
};
