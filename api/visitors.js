const path = require("path");

if (!process.env.KV_REST_API_URL && !process.env.UPSTASH_REDIS_REST_URL) {
  require("dotenv").config({ path: path.join(process.cwd(), ".env.local") });
  require("dotenv").config({
    path: path.join(process.cwd(), ".env.development.local"),
  });
}

const COUNT_KEY = "portfolio-visitor-count";

function getRedisRestConfig() {
  const baseUrl =
    process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL;
  const token =
    process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN;

  return { baseUrl, token };
}

async function upstash(path, { readOnly = false } = {}) {
  const { baseUrl, token: writeToken } = getRedisRestConfig();
  const token =
    readOnly && process.env.KV_REST_API_READ_ONLY_TOKEN
      ? process.env.KV_REST_API_READ_ONLY_TOKEN
      : writeToken;

  if (!baseUrl || !token) {
    return null;
  }

  const root = baseUrl.replace(/\/$/, "");
  const response = await fetch(`${root}/${path}`, {
    headers: { Authorization: `Bearer ${token}` },
  });

  if (!response.ok) {
    throw new Error(`Upstash request failed: ${response.status}`);
  }

  return response.json();
}

module.exports = async function handler(req, res) {
  if (req.method === "OPTIONS") {
    res.setHeader("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
    res.setHeader("Access-Control-Allow-Headers", "Content-Type");
    return res.status(204).end();
  }

  if (req.method !== "GET" && req.method !== "POST") {
    res.setHeader("Allow", "GET, POST, OPTIONS");
    return res.status(405).json({ error: "Method not allowed" });
  }

  const { baseUrl, token } = getRedisRestConfig();
  if (!baseUrl || !token) {
    return res.status(503).json({
      count: null,
      error: "Visitor storage is not configured",
    });
  }

  try {
    if (req.method === "POST") {
      const data = await upstash(`incr/${encodeURIComponent(COUNT_KEY)}`);
      return res.status(200).json({ count: data.result });
    }

    const data = await upstash(`get/${encodeURIComponent(COUNT_KEY)}`, {
      readOnly: true,
    });
    const count = data.result != null ? Number(data.result) : 0;
    return res.status(200).json({ count });
  } catch (error) {
    console.error("visitors api:", error);
    return res.status(500).json({ count: null, error: "Failed to read visitor count" });
  }
}