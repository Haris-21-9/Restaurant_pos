import { describe, it, expect, vi, afterEach } from "vitest";
import { resolveBrandAssetUrl, normalizeSettingsAssets, getBackendOrigin } from "../lib/brandAsset";

describe("brandAsset URL sanitization", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("rewrites localhost:8000 and 127.0.0.1:8000 URLs to the active backend origin", () => {
    const origin = getBackendOrigin();
    const isProd = origin.startsWith("https://");
    expect(
      resolveBrandAssetUrl("http://localhost:8000/storage/branding/logo_1792872313_6add0f79b8e44.jfif"),
    ).toBe(isProd ? `${origin}/api/branding/logo` : `${origin}/storage/branding/logo_1792872313_6add0f79b8e44.jfif`);

    expect(
      resolveBrandAssetUrl("http://127.0.0.1:8000/storage/branding/favicon_1792872314_6add0f7ac0e33.jfif"),
    ).toBe(isProd ? `${origin}/api/branding/favicon` : `${origin}/storage/branding/favicon_1792872314_6add0f7ac0e33.jfif`);
  });

  it("resolves relative /storage/, /branding/, and /api/branding/ paths to backend origin", () => {
    const origin = getBackendOrigin();
    expect(resolveBrandAssetUrl("/api/branding/logo?v=123")).toBe(`${origin}/api/branding/logo?v=123`);
    expect(resolveBrandAssetUrl("/branding/logo.jfif")).toBe(`${origin}/branding/logo.jfif`);
    expect(resolveBrandAssetUrl("/storage/branding/logo.svg")).toBe(`${origin}/storage/branding/logo.svg`);
  });

  it("preserves data: and blob: URIs and local root paths like /favicon.ico", () => {
    expect(resolveBrandAssetUrl("data:image/png;base64,abc")).toBe("data:image/png;base64,abc");
    expect(resolveBrandAssetUrl("blob:https://example.com/123")).toBe("blob:https://example.com/123");
    expect(resolveBrandAssetUrl("/favicon.ico")).toBe("/favicon.ico");
  });

  it("upgrades external http:// URLs to https:// when running on HTTPS", () => {
    const origProtocol = window.location.protocol;
    Object.defineProperty(window, "location", {
      writable: true,
      value: { ...window.location, protocol: "https:" },
    });

    expect(resolveBrandAssetUrl("http://cdn.example.com/logo.png")).toBe("https://cdn.example.com/logo.png");

    Object.defineProperty(window, "location", {
      writable: true,
      value: { ...window.location, protocol: origProtocol },
    });
  });

  it("normalizes all branding asset fields and strips raw base64 blobs from settings", () => {
    const origin = getBackendOrigin();
    const normalized = normalizeSettingsAssets({
      app_name: "Restaurant",
      app_logo: "http://localhost:8000/storage/branding/logo_1792872313_6add0f79b8e44.jfif",
      app_favicon: "http://localhost:8000/storage/branding/favicon_1792872314_6add0f7ac0e33.jfif",
      manager_logo: "http://127.0.0.1:8000/api/branding/logo?v=1",
      app_logo_data: "data:image/jpeg;base64,shouldBeStripped",
      app_favicon_data: "data:image/jpeg;base64,shouldBeStripped",
    });

    expect(normalized.app_logo).toBe(`${origin}/storage/branding/logo_1792872313_6add0f79b8e44.jfif`);
    expect(normalized.app_favicon).toBe(`${origin}/storage/branding/favicon_1792872314_6add0f7ac0e33.jfif`);
    expect(normalized.manager_logo).toBe(`${origin}/api/branding/logo?v=1`);
    expect(normalized.app_logo_data).toBeUndefined();
    expect(normalized.app_favicon_data).toBeUndefined();
  });
});
