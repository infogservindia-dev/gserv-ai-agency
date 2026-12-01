import type { MetadataRoute } from "next";

const BASE = "https://ai.gserv.in";
const PAGES = ["", "/services", "/industries", "/about", "/contact", "/demo", "/privacy", "/terms"];

export default function sitemap(): MetadataRoute.Sitemap {
  return PAGES.map((p) => ({
    url: `${BASE}${p}`,
    lastModified: new Date("2026-12-01"),
    changeFrequency: p === "" ? "weekly" : "monthly",
    priority: p === "" ? 1 : p === "/demo" || p === "/services" ? 0.8 : 0.7,
  }));
}
