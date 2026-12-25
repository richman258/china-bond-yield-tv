const json = (data, status = 200) => new Response(JSON.stringify(data, null, 2), {
  status,
  headers: {
    "content-type": "application/json; charset=utf-8",
    "cache-control": "no-store",
    "access-control-allow-origin": "*"
  }
});

export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    if (url.pathname === "/api/status") {
      return json({
        ok: true,
        project: "China Bond Yield TV",
        marketDataEnabled: false,
        status: "provider_not_configured",
        source: "待验证官方/授权数据源",
        updatedAt: null,
        message: "Live market data is disabled until a provider and its permitted API access are verified."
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
