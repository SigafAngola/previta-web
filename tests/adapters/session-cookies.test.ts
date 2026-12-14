import { describe, expect, it } from "vitest";
import { decodeSession, decodeTenant, encodeSession, readSession, sessionCookieOptions } from "@/adapters/session/session-cookies";
import type { AuthTokens } from "@/core/identity/domain";

const tokens: AuthTokens = {
  accessToken: "eyJ.a.b",
  accessTokenExpiresAt: new Date("2026-12-13T10:10:00Z"),
  refreshToken: "refresh+/=",
  refreshTokenExpiresAt: new Date("2026-12-14T10:00:00Z"),
  sessionId: "8d1f0b3e-9a3c-4d55-9b1a-2f0f1c2d3e4f",
};

describe("cookies de sessão", () => {
  it("codifica e descodifica sem perder nada", () => {
    expect(decodeSession(encodeSession(tokens))).toEqual(tokens);
  });

  it("trata cookies ausentes, adulterados ou incompletos como sem sessão", () => {
    expect(decodeSession(undefined)).toBeNull();
    expect(decodeSession("lixo")).toBeNull();
    expect(decodeSession(Buffer.from(JSON.stringify({ at: "x" })).toString("base64url"))).toBeNull();
  });

  it("é httpOnly, SameSite=Lax e expira com o refresh token", () => {
    expect(sessionCookieOptions(tokens, true)).toEqual({
      httpOnly: true,
      sameSite: "lax",
      secure: true,
      path: "/",
      expires: tokens.refreshTokenExpiresAt,
    });
  });

  it("guarda se a sessão sobrevive ao fecho do browser", () => {
    expect(readSession(encodeSession(tokens))).toEqual({ tokens, persistent: true });
    expect(readSession(encodeSession(tokens, false))).toEqual({ tokens, persistent: false });
  });

  it("sem \"Manter sessão iniciada\", o cookie não tem data de expiração (acaba quando o browser fecha)", () => {
    expect(sessionCookieOptions(tokens, true, false)).toEqual({ httpOnly: true, sameSite: "lax", secure: true, path: "/" });
  });

  it("só aceita GUIDs como organização activa", () => {
    expect(decodeTenant("8d1f0b3e-9a3c-4d55-9b1a-2f0f1c2d3e4f")).toBe("8d1f0b3e-9a3c-4d55-9b1a-2f0f1c2d3e4f");
    expect(decodeTenant("x\r\nX-Evil: 1")).toBeNull();
  });
});
