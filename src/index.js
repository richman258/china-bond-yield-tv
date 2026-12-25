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
  chinabond: "https://yield.chinabond.com.cn/cbweb-cbrc-web/cbrc/showHistory?locale=en_US"
};

async function inspectSource(url) {
  try {
    const response = await fetch(url, {
      headers: {
        "user-agent": "Mozilla/5.0 (compatible; ChinaBondYieldTV/1.0)",
        "accept": "text/html,application/xhtml+xml"
      },
      signal: AbortSignal.timeout(10000)
    });
    const html = await response.text();
    const scripts = [...html.matchAll(/<script[^>]+src=["']([^"']+)["']/gi)].map(m => {
      try { return new URL(m[1], url).href; } catch { return m[1]; }
    });
    const patterns = [
      /https?:\/\/[^"'\s<>]+/gi,
      /(?:ajax|api|query|curve|history|yield)[A-Za-z0-9_./?=&%-]*/gi
    ];
    const matches = [];
    for (const pattern of patterns) {
      for (const match of html.matchAll(pattern)) {
        const value = match[0].slice(0, 300);
        if (!matches.includes(value)) matches.push(value);
        if (matches.length >= 30) break;
      }
    }
    const titleMatch = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
    return {
      ok: response.ok,
      httpStatus: response.status,
      contentType: response.headers.get("content-type"),
      finalUrl: response.url,
      htmlBytes: html.length,
      pageTitle: (titleMatch?.[1] || "").replace(/<[^>]+>/g, "").trim(),
      scriptUrls: scripts.slice(0, 30),
      endpointClues: matches.slice(0, 30)
    };
  } catch (error) {
    return { ok: false, error: String(error).slice(0, 240) };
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

    // Temporary, fixed-destination diagnostic. It cannot fetch arbitrary user-supplied URLs.
    if (url.pathname === "/api/source-probe") {
      const [cfets, chinabond] = await Promise.all([
        inspectSource(SOURCE_PAGES.cfets),
        inspectSource(SOURCE_PAGES.chinabond)
      ]);
      return json({
        ok: true,
        diagnostic: "temporary-upstream-page-inspection",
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
