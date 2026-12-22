export type ParsedUA = {
  device: "mobile" | "tablet" | "desktop" | "bot";
  browser: string;
  os: string;
};

const BOT_RE =
  /bot|crawler|spider|crawling|facebookexternalhit|slurp|preview|curl|wget|python-requests|httpclient|headless|monitor|uptime/i;

export function parseUserAgent(ua: string | null): ParsedUA {
  if (!ua) return { device: "bot", browser: "Unknown", os: "Unknown" };

  let device: ParsedUA["device"] = "desktop";
  if (BOT_RE.test(ua)) device = "bot";
  else if (/ipad|tablet|(android(?!.*mobile))/i.test(ua)) device = "tablet";
  else if (/mobi|iphone|ipod|android/i.test(ua)) device = "mobile";

  let os = "Other";
  if (/windows/i.test(ua)) os = "Windows";
  else if (/iphone|ipad|ipod/i.test(ua)) os = "iOS";
  else if (/android/i.test(ua)) os = "Android";
  else if (/mac os x|macintosh/i.test(ua)) os = "macOS";
  else if (/cros/i.test(ua)) os = "ChromeOS";
  else if (/linux/i.test(ua)) os = "Linux";

  let browser = "Other";
  if (/edg(e|a|ios)?\//i.test(ua)) browser = "Edge";
  else if (/opr\/|opera/i.test(ua)) browser = "Opera";
  else if (/samsungbrowser/i.test(ua)) browser = "Samsung Internet";
  else if (/firefox|fxios/i.test(ua)) browser = "Firefox";
  else if (/chrome|crios/i.test(ua)) browser = "Chrome";
  else if (/safari/i.test(ua)) browser = "Safari";

  return { device, browser, os };
}
