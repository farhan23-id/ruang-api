import { beforeEach, describe, expect, it, jest } from "@jest/globals";
import type { Request, Response } from "express";
import type { } from "../../src/types/express.js";

const getUser = jest.fn<(token: string) => Promise<unknown>>();
const findUnique = jest.fn<(args: unknown) => Promise<unknown>>();

jest.unstable_mockModule("../../src/config/supabase.js", () => ({
  supabaseAdmin: { auth: { getUser } },
}));
jest.unstable_mockModule("../../src/lib/prisma.js", () => ({
  prisma: { profile: { findUnique } },
}));

const { verifyToken, loadProfile } = await import("../../src/middlewares/auth.js");
const { requireAdmin } = await import("../../src/middlewares/role.js");

const res = {} as Response;
const next = jest.fn();
const makeReq = (data: object) => ({ headers: {}, ...data }) as unknown as Request;
const withToken = () => makeReq({ headers: { authorization: "Bearer abc" } });

beforeEach(() => {
  jest.resetAllMocks();
});

describe("verifyToken", () => {
  it("401 tanpa token", async () => {
    await expect(verifyToken(makeReq({}), res, next)).rejects.toMatchObject({ statusCode: 401 });
    expect(getUser).not.toHaveBeenCalled();
  });

  it("401 kalau token tidak valid", async () => {
    getUser.mockResolvedValue({ data: { user: null }, error: new Error("invalid") });
    await expect(verifyToken(withToken(), res, next)).rejects.toMatchObject({ statusCode: 401 });
  });

  it("lanjut kalau token valid", async () => {
    getUser.mockResolvedValue({ data: { user: { id: "u1" } }, error: null });
    const req = withToken();
    await verifyToken(req, res, next);
    expect(req.authUser).toEqual({ id: "u1" });
    expect(next).toHaveBeenCalled();
  });
});

describe("loadProfile", () => {
  const req = () => makeReq({ authUser: { id: "u1" } });

  it("401 kalau Profile belum ada", async () => {
    findUnique.mockResolvedValue(null);
    await expect(loadProfile(req(), res, next)).rejects.toMatchObject({ statusCode: 401 });
  });

  it("403 kalau akun nonaktif", async () => {
    findUnique.mockResolvedValue({ id: "u1", isActive: false });
    await expect(loadProfile(req(), res, next)).rejects.toMatchObject({ statusCode: 403 });
  });
});

describe("requireAdmin", () => {
  it("menolak USER", () => {
    const req = makeReq({ user: { role: "USER" } });
    expect(() => requireAdmin(req, res, next)).toThrow("Akses khusus admin");
    expect(next).not.toHaveBeenCalled();
  });

  it("meloloskan ADMIN", () => {
    requireAdmin(makeReq({ user: { role: "ADMIN" } }), res, next);
    expect(next).toHaveBeenCalled();
  });
});
