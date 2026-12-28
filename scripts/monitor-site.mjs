#!/usr/bin/env node
/**
 * Automated website uptime, SSL, SEO, compression, security header, and asset health checker.
 * Designed for daily scheduled runs (8:00 AM IST via GitHub Actions) and local/pre-deploy smoke tests.
 *
 * Usage:
 *   node scripts/monitor-site.mjs https://onlineshoolini.in
 *   node scripts/monitor-site.mjs http://127.0.0.1:3005 --skip-tls
 */

import fs from 'node:fs';
import tls from 'node:tls';

const args = process.argv.slice(2);
const targetArg = args.find((a) => !a.startsWith('--'));
const skipTls = args.includes('--skip-tls');
const jsonOutIdx = args.indexOf('--output-json');
const jsonOutPath = jsonOutIdx !== -1 ? args[jsonOutIdx + 1] : '';

const rawBase = (targetArg || process.env.MONITOR_URL || 'https://onlineshoolini.in').trim().replace(/\/+$/, '');
const parsedTarget = new URL(rawBase);
const isHttps = parsedTarget.protocol === 'https:';

const results = [];
const warnings = [];
let hasFailure = false;

function record(category, name, ok, detail, extra = {}) {
  results.push({ category, name, ok, detail, ...extra });
  if (!ok) hasFailure = true;
}

function recordWarn(name, detail) {
  warnings.push({ name, detail });
}

async function timedFetch(pathOrUrl, options = {}) {
  const url = pathOrUrl.startsWith('http') ? pathOrUrl : `${rawBase}${pathOrUrl}`;
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), options.timeoutMs || 20000);
  const start = performance.now();
  try {
    const res = await fetch(url, {
      method: options.method || 'GET',
      redirect: 'follow',
      signal: controller.signal,
      headers: {
        'User-Agent': 'ShooliniOnline-HealthMonitor/1.0',
        'Accept-Encoding': 'gzip, br',
        ...(options.headers || {}),
      },
    });
    const text = options.skipBody ? '' : await res.text();
    const latencyMs = Math.round(performance.now() - start);
    return { ok: true, res, text, latencyMs, url };
  } catch (err) {
    const latencyMs = Math.round(performance.now() - start);
    return {
      ok: false,
      error: err instanceof Error ? err.message : String(err),
      latencyMs,
      url,
    };
  } finally {
    clearTimeout(timeout);
  }
}

async function checkTlsCertificate(hostname, port = 443) {
  return new Promise((resolve) => {
    const socket = tls.connect(
      { host: hostname, port, servername: hostname, rejectUnauthorized: true },
      () => {
        try {
          const cert = socket.getPeerCertificate();
          socket.end();
          if (!cert || !cert.valid_to) {
            resolve({ ok: false, detail: 'Missing peer SSL certificate metadata' });
            return;
          }
          const validTo = new Date(cert.valid_to);
          const daysRemaining = Math.floor((validTo.getTime() - Date.now()) / (1000 * 60 * 60 * 24));
          resolve({
            ok: daysRemaining > 14,
            daysRemaining,
            validTo: validTo.toISOString().slice(0, 10),
            issuer: cert.issuer?.O || cert.issuer?.CN || 'Unknown CA',
            detail: `Expires ${validTo.toISOString().slice(0, 10)} (${daysRemaining} days remaining)`,
          });
        } catch (err) {
          socket.destroy();
          resolve({ ok: false, detail: err instanceof Error ? err.message : String(err) });
        }
      }
    );
    socket.setTimeout(10000, () => {
      socket.destroy();
      resolve({ ok: false, detail: 'TLS handshake timed out after 10s' });
    });
    socket.on('error', (err) => {
      resolve({ ok: false, detail: err.message });
    });
  });
}

async function main() {
  // 1. Primary Pages & Performance Latency
  const home = await timedFetch('/shoolini-university-online');
  if (!home.ok) {
    record('Availability', 'GET /shoolini-university-online', false, home.error, { latencyMs: home.latencyMs });
  } else {
    const ct = home.res.headers.get('content-type') || '';
    const ce = home.res.headers.get('content-encoding') || 'none';
    const hasTitle = /<title>[^<]+<\/title>/i.test(home.text);
    const hasCanonical = /<link\s+rel="canonical"/i.test(home.text);
    const ok = home.res.status === 200 && ct.includes('text/html') && hasTitle && hasCanonical;
    record(
      'Availability',
      'GET /shoolini-university-online',
      ok,
      `HTTP ${home.res.status} in ${home.latencyMs}ms | encoding=${ce} | canonical=${hasCanonical}`,
      { status: home.res.status, latencyMs: home.latencyMs }
    );

    if (home.latencyMs > 3000) {
      recordWarn('Cold-Start / High TTFB', `Homepage responded in ${home.latencyMs}ms (>3000ms threshold)`);
    }

    // Security Headers Check
    const nosniff = home.res.headers.get('x-content-type-options') === 'nosniff';
    const referrer = Boolean(home.res.headers.get('referrer-policy'));
    const csp = home.res.headers.get('content-security-policy') || '';
    const hsts = home.res.headers.get('strict-transport-security') || '';
    const hasHardenedCsp = Boolean(csp) && !/script-src[^;]*'unsafe-inline'/.test(csp);
    record(
      'Security',
      'Security Headers & CSP',
      nosniff && referrer && hasHardenedCsp && (!isHttps || Boolean(hsts)),
      `nosniff=${nosniff} | referrer=${referrer} | strict-csp=${hasHardenedCsp} | hsts=${Boolean(hsts)}`
    );

    // Compression Check
    const compressed = ce.includes('br') || ce.includes('gzip');
    record(
      'Performance',
      'HTTP Compression (br/gzip)',
      compressed,
      `Content-Encoding: ${ce}`
    );

    // Asset & Internal Link Sanity Check
    const assetMatches = [
      ...home.text.matchAll(/(?:src|href)="(\/(?:assets|src\/assets|favicon\.svg|site\.webmanifest|icon-512x512\.png)[^"]*)"/gi),
    ].map((m) => m[1]);
    const uniqueAssets = [...new Set(assetMatches)].slice(0, 12);
    let brokenAssets = 0;
    for (const assetPath of uniqueAssets) {
      const check = await timedFetch(assetPath, { method: 'GET', skipBody: false, timeoutMs: 10000 });
      if (!check.ok || check.res.status >= 400 || (assetPath.endsWith('.js') && check.text.length === 0)) {
        brokenAssets += 1;
        record('Assets', `Asset ${assetPath}`, false, check.ok ? `HTTP ${check.res.status} (${check.text.length} bytes)` : check.error);
      }
    }
    if (brokenAssets === 0) {
      record('Assets', 'Referenced Assets & Manifest Check', true, `${uniqueAssets.length} static assets returned HTTP < 400`);
    }
  }

  for (const pagePath of ['/shoolini-university-online/programme', '/blogs']) {
    const res = await timedFetch(pagePath);
    const ok = res.ok && res.res.status === 200;
    record(
      'Availability',
      `GET ${pagePath}`,
      ok,
      res.ok ? `HTTP ${res.res.status} in ${res.latencyMs}ms` : res.error,
      { latencyMs: res.latencyMs }
    );
  }

  // 2. SEO Checks
  const robots = await timedFetch('/robots.txt');
  record(
    'SEO',
    'GET /robots.txt',
    robots.ok && robots.res.status === 200 && robots.text.includes('Sitemap:'),
    robots.ok ? `HTTP ${robots.res.status}, Sitemap directive present=${robots.text.includes('Sitemap:')}` : robots.error
  );

  const sitemap = await timedFetch('/sitemap.xml');
  const sitemapLocs = [...sitemap.text.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
  const uniqueLocs = new Set(sitemapLocs);
  const scrollAnchorPaths = ['/programme', '/approvals', '/eligibility', '/application-process', '/about-us', '/why-us'];
  const hasDuplicateScrollAnchors = sitemapLocs.some((loc) =>
    scrollAnchorPaths.some((suffix) => loc.endsWith(`/shoolini-university-online${suffix}`))
  );
  const sitemapOk =
    sitemap.ok &&
    sitemap.res.status === 200 &&
    sitemap.text.includes('<urlset') &&
    sitemap.text.includes('/shoolini-university-online') &&
    uniqueLocs.size === sitemapLocs.length &&
    !hasDuplicateScrollAnchors;
  record(
    'SEO',
    'GET /sitemap.xml',
    sitemapOk,
    sitemap.ok
      ? `HTTP ${sitemap.res.status}, URLs=${sitemapLocs.length}, unique=${uniqueLocs.size}, scrollAnchors=${hasDuplicateScrollAnchors}`
      : sitemap.error
  );

  const llms = await timedFetch('/llms.txt');
  const llmsCt = llms.ok ? llms.res.headers.get('content-type') || '' : '';
  record(
    'SEO',
    'GET /llms.txt',
    Boolean(llms.ok && llms.res.status === 200 && llmsCt.includes('text/plain')),
    llms.ok ? `HTTP ${llms.res.status} (${llmsCt})` : llms.error
  );

  const soft404Check = await timedFetch('/nonexistent-seo-test.html');
  record(
    'SEO',
    'Soft-404 Guard (/nonexistent-seo-test.html)',
    Boolean(soft404Check.ok && soft404Check.res.status === 404),
    soft404Check.ok ? `HTTP ${soft404Check.res.status} (expected 404)` : soft404Check.error
  );

  // 3. API & Database Readiness Checks
  const health = await timedFetch('/api/health');
  let healthJson = null;
  if (health.ok) {
    try {
      healthJson = JSON.parse(health.text);
    } catch {
      healthJson = null;
    }
  }
  record(
    'API',
    'GET /api/health',
    Boolean(health.ok && health.res.status === 200 && healthJson?.ok),
    health.ok
      ? `HTTP ${health.res.status} in ${health.latencyMs}ms | leadsReady=${Boolean(healthJson?.ready)} | cmsReady=${Boolean(healthJson?.cmsReady)}`
      : health.error
  );

  const blogsApi = await timedFetch('/api/blogs');
  let blogsCount = 0;
  let blogsValid = false;
  if (blogsApi.ok && blogsApi.res.status === 200) {
    try {
      const data = JSON.parse(blogsApi.text);
      blogsValid = Boolean(data?.ok && Array.isArray(data?.posts));
      blogsCount = data?.posts?.length || 0;
    } catch {
      blogsValid = false;
    }
  }
  record(
    'API',
    'GET /api/blogs',
    blogsValid,
    blogsApi.ok ? `HTTP ${blogsApi.res.status} in ${blogsApi.latencyMs}ms | posts=${blogsCount}` : blogsApi.error
  );

  const adminUnauth = await timedFetch('/api/admin/stats');
  record(
    'Security',
    'Unauthenticated Admin Guard (/api/admin/stats)',
    Boolean(adminUnauth.ok && adminUnauth.res.status === 401),
    adminUnauth.ok ? `Returned HTTP ${adminUnauth.res.status} (expected 401)` : adminUnauth.error
  );

  const adminStatus = await timedFetch('/api/blog-admin/status');
  record(
    'API',
    'GET /api/blog-admin/status',
    Boolean(adminStatus.ok && adminStatus.res.status === 200),
    adminStatus.ok ? `HTTP ${adminStatus.res.status} in ${adminStatus.latencyMs}ms` : adminStatus.error
  );

  // 4. SSL/TLS Certificate Check
  if (isHttps && !skipTls) {
    const tlsRes = await checkTlsCertificate(parsedTarget.hostname, Number(parsedTarget.port) || 443);
    record('SSL', `TLS Certificate (${parsedTarget.hostname})`, tlsRes.ok, tlsRes.detail);
  }

  const nowIst = new Intl.DateTimeFormat('en-IN', {
    dateStyle: 'medium',
    timeStyle: 'short',
    timeZone: 'Asia/Kolkata',
  }).format(new Date());

  const lines = [
    `## Shoolini University Online — Daily Site Health Report`,
    `- **Target:** \`${rawBase}\``,
    `- **Checked At (IST):** ${nowIst}`,
    `- **Overall Status:** ${hasFailure ? 'FAILED' : 'HEALTHY'}`,
    '',
    '| Category | Check | Status | Details |',
    '|---|---|---|---|',
    ...results.map(
      (r) =>
        `| ${r.category} | ${r.name} | ${r.ok ? 'PASS' : 'FAIL'} | ${String(r.detail).replace(/\|/g, '\\|')} |`
    ),
  ];

  if (warnings.length > 0) {
    lines.push('', '### Warnings');
    for (const w of warnings) {
      lines.push(`- **${w.name}:** ${w.detail}`);
    }
  }

  const report = lines.join('\n');
  console.log(report);

  if (jsonOutPath) {
    fs.writeFileSync(
      jsonOutPath,
      JSON.stringify(
        {
          target: rawBase,
          checkedAtIst: nowIst,
          healthy: !hasFailure,
          results,
          warnings,
          markdown: report,
        },
        null,
        2
      )
    );
  }

  if (process.env.GITHUB_STEP_SUMMARY) {
    fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY, `${report}\n`);
  }

  process.exit(hasFailure ? 1 : 0);
}

main().catch((err) => {
  console.error('Monitor execution failed:', err);
  process.exit(1);
});
