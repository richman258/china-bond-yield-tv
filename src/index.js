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

function absoluteUrl(value, base) {
  try { return new URL(value, base).href; } catch { return value; }
}

async function inspectSource(url) {
  try {
    const response = await fetch(url, {
      headers: {
        "user-agent": "Mozilla/5.0 (compatible; ChinaBondYieldTV/1.0)",
        "accept": "text/html,application/xhtml+xml"
      },
      signal: AbortSignal.timeout(12000)
    });
    const html = await response.text();
    const scriptTags = [...html.matchAll(/<script([^>]*)>([\\s\\S]*?)<\\/script>/gi)];
    const scriptUrls = scriptTags
      .map(m => m[1].match(/src=["']([^"']+)["']/i)?.[1])
      .filter(Boolean).map(x => absoluteUrl(x, response.url));
    const inlineScripts = scriptTags
      .filter(m => !/\\bsrc=/i.test(m[1]))
      .map(m => m[2].trim()).filter(Boolean);
    const keywordSnippets = [];
    const sourceText = html + "\\n" + inlineScripts.join("\\n");
    for (const keyword of ["ajax", "fetch(", "XMLHttpRequest", "bmkycvrty", "yield", "curve", "query", "echarts", ".do", ".json"]) {
      let from = 0, count = 0;
      while ((from = sourceText.toLowerCase().indexOf(keyword.toLowerCase(), from)) !== -1 && count < 4) {
        keywordSnippets.push({ keyword, snippet: sourceText.slice(Math.max(0, from - 180), Math.min(sourceText.length, from + 420)).replace(/\\s+/g, " ") });
        from += keyword.length;
        count++;
        if (keywordSnippets.length >= 28) break;
      }
      if (keywordSnippets.length >= 28) break;
    }
    const titleMatch = html.match(/<title[^>]*>([\\s\\S]*?)<\\/title>/i);
    const chartHints = [...html.matchAll(/(?:id|class)=["'][^"']*(?:chart|curve|yield)[^"']*["']/gi)]
      .slice(0, 20).map(m => m[0]);
    return {
      ok: response.ok,
      httpStatus: response.status,
      contentType: response.headers.get("content-type"),
      finalUrl: response.url,
      htmlBytesApprox: new TextEncoder().encode(html).length,
      pageTitle: (titleMatch?.[1] || "").replace(/<[^>]+>/g, "").trim(),
      scriptUrls: scriptUrls.slice(0, 30),
      inlineScriptCount: inlineScripts.length,
      inlineScripts: inlineScripts.map(s => s.slice(0, 5000)).slice(0, 8),
      chartHints,
      keywordSnippets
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

    // Temporary fixed-destination diagnostic; it cannot fetch arbitrary user-supplied URLs.
    if (url.pathname === "/api/source-probe") {
      const [cfets, chinabond] = await Promise.all([
        inspectSource(SOURCE_PAGES.cfets),
        inspectSource(SOURCE_PAGES.chinabond)
      ]);
      return json({
        ok: true,
        diagnostic: "CFETS inline-script and endpoint inspection",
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
