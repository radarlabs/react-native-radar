// Response shapes that the native bridges send to JS for each verified response format.
// They follow `toJson()` (Android 5.1.0) and `dictionaryValue()` (iOS 4.1.0). `npm run typecheck`
// checks these fixtures against the TS types, so the types and the shapes must stay in agreement.
import { NativeModules } from "react-native";
import Radar from "../src/index.native";
import type {
  RadarRevealRiskCallback,
  RadarRevealRiskToken,
  RadarTrackVerifiedCallback,
  RadarVerifiedLocationToken,
} from "../src/@types/types";

const mockModule = NativeModules.RNRadar;

const verifiedTokens = {
  jws: {
    format: "jws",
    _id: "verified-jws-id",
    user: { _id: "user-id" } as RadarVerifiedLocationToken["user"],
    events: [],
    token: "header.payload.signature",
    expiresAt: new Date("2026-12-08T19:00:25.485Z"),
    expiresIn: 477,
    passed: true,
    verificationLevel: "precise",
  },
  // The JWE payload is encrypted, so the SDKs read no user or events.
  jwe: {
    format: "jwe",
    _id: "verified-jwe-id",
    token: "encrypted-token",
    expiresAt: new Date("2026-12-08T19:00:25.485Z"),
    expiresIn: 477,
    passed: true,
    verificationLevel: "ip",
    requiredVerificationLevel: "precise",
  },
  // ID responses have no token, expiry, or result. The bridges do not send `passed` or `expiresIn`.
  id: {
    format: "id",
    _id: "verified-id-id",
    verificationLevel: "ip",
  },
} satisfies Record<string, RadarVerifiedLocationToken>;

const revealRiskTokens = {
  jws: {
    format: "jws",
    _id: "reveal-jws-id",
    risk: { level: "low", reasons: [] },
    network: {},
    device: {},
    token: "header.payload.signature",
    expiresAt: new Date("2026-12-08T19:14:21.500Z"),
    expiresIn: 1200,
  },
  jwe: {
    format: "jwe",
    _id: "reveal-jwe-id",
    token: "encrypted-token",
    expiresAt: new Date("2026-12-08T19:14:21.500Z"),
    expiresIn: 1200,
  },
  id: {
    format: "id",
    _id: "reveal-id-id",
  },
} satisfies Record<string, RadarRevealRiskToken>;

describe.each(Object.entries(verifiedTokens))("trackVerified %s response", (format, token) => {
  test("passes the token through, with its _id", async () => {
    const response: RadarTrackVerifiedCallback = { status: "SUCCESS", token };
    mockModule.trackVerified.mockResolvedValueOnce(response);

    const result = await Radar.trackVerified();

    expect(result).toEqual(response);
    expect(result.token?.format).toBe(format);
    expect(result.token?._id).toBe(token._id);
  });
});

describe.each(Object.entries(revealRiskTokens))("revealRisk %s response", (format, token) => {
  test("passes the token through, with its _id", async () => {
    const response: RadarRevealRiskCallback = { status: "SUCCESS", token };
    mockModule.revealRisk.mockResolvedValueOnce(response);

    const result = await Radar.revealRisk();

    expect(result).toEqual(response);
    expect(result.token?.format).toBe(format);
    expect(result.token?._id).toBe(token._id);
  });
});

test("id responses have no passed or expiresIn", () => {
  const token: RadarVerifiedLocationToken = verifiedTokens.id;
  expect(token.passed).toBeUndefined();
  expect(token.expiresIn).toBeUndefined();
});
