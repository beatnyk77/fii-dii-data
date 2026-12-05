// NSE proxy for fii-dii-data. Forwards only allow-listed NSE hosts, requires a shared key.
const ALLOWED = new Set(["www.nseindia.com", "nsearchives.nseindia.com"]);
const UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36";

export default {
  async fetch(request, env) {
    if (!env.PROXY_KEY || request.headers.get("x-proxy-key") !== env.PROXY_KEY) {
      return new Response("forbidden", { status: 403 });
    }
    const target = new URL(request.url).searchParams.get("url");
    let u;
    try { u = new URL(target); } catch { return new Response("bad url", { status: 400 }); }
    if (u.protocol !== "https:" || !ALLOWED.has(u.hostname)) {
      return new Response("host not allowed", { status: 400 });
    }
    const base = {
      "User-Agent": UA,
      "Accept-Language": "en-US,en;q=0.9",
      "Referer": "https://www.nseindia.com/reports-indices-fii-dii-trading-activity",
    };
    // NSE API needs session cookies from the home page first.
    let cookie = "";
    if (u.hostname === "www.nseindia.com") {
      const home = await fetch("https://www.nseindia.com/", { headers: { ...base, Accept: "text/html" } });
      cookie = (home.headers.getAll ? home.headers.getAll("set-cookie") : [home.headers.get("set-cookie") || ""])
        .map((c) => c.split(";")[0]).filter(Boolean).join("; ");
    }
    const res = await fetch(u.toString(), { headers: { ...base, Accept: "*/*", Cookie: cookie } });
    return new Response(res.body, {
      status: res.status,
      headers: { "content-type": res.headers.get("content-type") || "application/octet-stream", "cache-control": "no-store" },
    });
  },
};
