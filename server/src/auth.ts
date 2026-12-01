import { randomBytes, scryptSync, timingSafeEqual } from "node:crypto";
import type { Request, Response, NextFunction } from "express";
import { Sessions, Users, type DbUser } from "./db";
import type { UserPublic } from "../../shared/src/types";

export function hashPassword(pw: string): string {
  const salt = randomBytes(16).toString("hex");
  const hash = scryptSync(pw, salt, 64).toString("hex");
  return `${salt}:${hash}`;
}

export function verifyPassword(pw: string, stored: string): boolean {
  const [salt, hash] = stored.split(":");
  if (!salt || !hash) return false;
  const calc = scryptSync(pw, salt, 64);
  const expected = Buffer.from(hash, "hex");
  return calc.length === expected.length && timingSafeEqual(calc, expected);
}

export function publicUser(u: DbUser): UserPublic {
  return { id: u.id, name: u.name, credits: u.credits, look: u.look };
}

export function userFromToken(token: string | undefined): DbUser | null {
  if (!token) return null;
  return Sessions.resolve(token);
}

export interface AuthedRequest extends Request {
  user?: DbUser;
}

export function requireAuth(req: AuthedRequest, res: Response, next: NextFunction) {
  const header = req.headers.authorization ?? "";
  const token = header.startsWith("Bearer ") ? header.slice(7) : undefined;
  const user = userFromToken(token);
  if (!user) {
    res.status(401).json({ error: "Sesión no válida" });
    return;
  }
  req.user = user;
  next();
}

export const VALID_NAME = /^[a-zA-Z0-9_]{3,16}$/;
