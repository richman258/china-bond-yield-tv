const json = (data, status = 200) => new Response(JSON.stringify(data, null, 2), {
  status,
  headers: {
    "content-type": "application/json; charset=utf-8",
    "cache-control": "no-store",
    "access-control-allow-origin": "*"
  }
});

const SOURCE_PAGES = {
  cfets: "https://www.chinamoney.org.cn/english/bmkycvrty/",
  chinabond: "https://yield.chinabond.com.cn/cbweb-cbrc-web/cbrc/showHistory?locale=cn_ZH&mark=1"
};

const HEADERS = {
  "user-agent": "Mozilla/5.0 (compatible; ChinaBondYieldTV/1.0)",
  "accept": "text/html,application/xhtml+xml,*/*"
};

function absoluteUrl(value, base) {
  try { return new URL(value, base).href; } catch { return value; }
}

function collectMatches(source, keywords, limit = 24) {
  const found = [];
  for (const keyword of keywords) {
    let from = 0;
    let count = 0;
    while ((from = source.toLowerCase().indexOf(keyword.toLowerCase(), from)) !== -1 && count < 3) {
      found.push({
        keyword,
        snippet: source.slice(Math.max(0, from - 180), Math.min(source.length, from + 420)).replace(/\s+/g, " ")
      });
      from += keyword.length;
      count++;
      if (found.length >= limit) return found;
    }
  }
  return found;
}

async function inspectSource(url) {
  try {
    const response = await fetch(url, {
      headers: HEADERS,
      signal: AbortSignal.timeout(12000)
    });
    const html = await response.text();
    const scriptTags = [...html.matchAll(/<script([^>]*)>([\s\S]*?)<\/script>/gi)];
    const scriptUrls = scriptTags
      .map(m => m[1].match(/src=["']([^"']+)["']/i)?.[1])
      .filter(Boolean).map(x => absoluteUrl(x, response.url));
    const inlineScripts = scriptTags
      .filter(m => !/\bsrc=/i.test(m[1]))
      .map(m => m[2].trim()).filter(Boolean);

    const assetResults = await Promise.all(scriptUrls.slice(0, 12).map(async assetUrl => {
      try {
        const assetResponse = await fetch(assetUrl, {
          headers: { ...HEADERS, "accept": "*/*" },
          signal: AbortSignal.timeout(8000)
        });
        const body = await assetResponse.text();
        return {
          url: assetUrl,
          httpStatus: assetResponse.status,
          bytesApprox: new TextEncoder().encode(body).length,
          clues: collectMatches(body, ["$.ajax", "ajax(", "XMLHttpRequest", "fetch(", "echarts", "series", "dataset", "yield", "curve", ".do", ".json"], 8)
        };
      } catch (error) {
        return { url: assetUrl, error: String(error).slice(0, 160) };
      }
    }));

    const forms = [...html.matchAll(/<form\b([^>]*)>/gi)].slice(0, 20).map(m => m[1].slice(0, 500));
    const iframes = [...html.matchAll(/<iframe\b([^>]*)>/gi)].slice(0, 20).map(m => m[1].slice(0, 500));
    const interestingInputs = [...html.matchAll(/<input\b[^>]*>/gi)]
      .map(m => m[0]).filter(x => /name=|id=|type=["']hidden/i.test(x)).slice(0, 40);
    const titleMatch = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i);

    return {
      ok: response.ok,
      httpStatus: response.status,
      contentType: response.headers.get("content-type"),
      finalUrl: response.url,
      htmlBytesApprox: new TextEncoder().encode(html).length,
      pageTitle: (titleMatch?.[1] || "").replace(/<[^>]+>/g, "").trim(),
      scriptUrls: scriptUrls.slice(0, 30),
      inlineScriptCount: inlineScripts.length,
      inlineScripts: inlineScripts.map(s => s.slice(0, 3000)).slice(0, 8),
      forms,
      iframes,
      interestingInputs,
      assetResults,
      pageClues: collectMatches(html, ["$.ajax", "ajax(", "XMLHttpRequest", "fetch(", "echarts", "series", "yield", "curve", "historyQuery", "historyDown", ".do", ".json"], 24)
    };
  } catch (error) {
    return { ok: false, error: String(error).slice(0, 240) };
  }
}


async function inspectChinaBondControls() {
  try {
    const response = await fetch(SOURCE_PAGES.chinabond, {
      headers: HEADERS,
      signal: AbortSignal.timeout(12000)
    });
    const html = await response.text();
    const selects = [...html.matchAll(/<select\\b([^>]*)>([\\s\\S]*?)<\\/select>/gi)].map(match => {
      const attrs = match[1];
      const body = match[2];
      const options = [...body.matchAll(/<option\\b([^>]*)>([\\s\\S]*?)<\\/option>/gi)].map(option => ({
        value: option[1].match(/\\bvalue=[\"']([^\"']*)[\"']/i)?.[1] ?? null,
        selected: /\\bselected\\b/i.test(option[1]),
        text: option[2].replace(/<[^>]+>/g, "").replace(/\\s+/g, " ").trim()
      }));
      return {
        id: attrs.match(/\\bid=[\"']([^\"']+)[\"']/i)?.[1] ?? null,
        name: attrs.match(/\\bname=[\"']([^\"']+)[\"']/i)?.[1] ?? null,
        options
      };
    });
    return {
      ok: response.ok,
      httpStatus: response.status,
      pageTitle: (html.match(/<title[^>]*>([\\s\\S]*?)<\\/title>/i)?.[1] || "").replace(/<[^>]+>/g, "").trim(),
      selects,
      historyQueryPath: "/cbweb-cbrc-web/cbrc/historyQuery",
      queryParameters: ["startDate", "endDate", "gjqx", "qxId", "locale", "mark"]
    };
  } catch (error) {
    return { ok: false, error: String(error).slice(0, 200) };
  }
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    if (url.pathname === "/api/status") {
      return json({
        ok: true,
        project: "China Bond Yield TV",
        marketDataEnabled: false,
        status: "provider_not_configured",
        source: "CFETS intraday and ChinaBond historical pages identified; automated data endpoints still under validation",
        updatedAt: null,
        message: "No live quote is served until the upstream data endpoint and permitted use are verified."
      });
    }

    if (url.pathname === "/api/source-probe/chinabond-controls") {
      return json({
        ok: true,
        diagnostic: "ChinaBond historical curve selector values",
        checkedAt: new Date().toISOString(),
        chinabond: await inspectChinaBondControls()
      });
    }

    // Fixed-destination diagnostic only; no arbitrary URL proxy is exposed.
    if (url.pathname === "/api/source-probe") {
      const [cfets, chinabond] = await Promise.all([
        inspectSource(SOURCE_PAGES.cfets),
        inspectSource(SOURCE_PAGES.chinabond)
      ]);
      return json({
        ok: true,
        diagnostic: "upstream page, form, iframe and referenced-script inspection",
        checkedAt: new Date().toISOString(),
        sources: { cfets, chinabond }
      });
    }

    if (url.pathname.startsWith("/api/")) {
      return json({
        ok: false,
        error: "market_data_unavailable",
        message: "No verified market-data provider is configured. No synthetic quotes are served."
      }, 503);
    }

    return env.ASSETS.fetch(request);
  }
};
