const http = require("node:http");
const fs = require("node:fs");
const path = require("node:path");

const PORT = Number(process.env.PORT || 4173);
const HOST = process.env.HOST || "0.0.0.0";
const PUBLIC_HOST = (process.env.PUBLIC_HOST || "https://combler.onrender.com").replace(/\/$/, "");
const COMBLER_DOMAIN = process.env.COMBLER_DOMAIN || "combler.local";
const DATA_DIR = path.join(__dirname, "published-sites");
const PUBLIC_FILES = new Set(["/", "/index.html", "/styles.css", "/app.js"]);
const memorySites = new Map();

try {
  fs.mkdirSync(DATA_DIR, { recursive: true });
} catch {
  // Some embedded runners can serve HTTP but not write files. Publishing still works in memory.
}

const palettes = {
  fresh: "linear-gradient(135deg, #0f7a69 0%, #2f66b4 54%, #d7a72d 100%)",
  studio: "linear-gradient(135deg, #17201b 0%, #cf5b46 58%, #f0c967 100%)",
  bright: "linear-gradient(135deg, #2f66b4 0%, #35a6a1 52%, #f4cf61 100%)",
};

function send(res, status, body, type = "text/plain; charset=utf-8") {
  res.writeHead(status, {
    "Content-Type": type,
    "Cache-Control": "no-store",
  });
  res.end(body);
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    let body = "";
    req.on("data", (chunk) => {
      body += chunk;
      if (body.length > 1_000_000) {
        reject(new Error("Request is too large"));
        req.destroy();
      }
    });
    req.on("end", () => resolve(body));
    req.on("error", reject);
  });
}

function escapeHtml(value) {
  return String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

function cleanSlug(value) {
  return String(value || "untitled")
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 42) || "untitled";
}

function safeSite(rawSite) {
  const slug = cleanSlug(rawSite.slug || rawSite.name || rawSite.title);
  const rawPages = Array.isArray(rawSite.pages) && rawSite.pages.length ? rawSite.pages : [{
    title: "Home",
    slug: "home",
    hero: rawSite.title || rawSite.name || "ComBler Site",
    tagline: rawSite.tagline || "",
    sections: rawSite.sections || [],
  }];

  return {
    slug,
    name: String(rawSite.name || rawSite.title || "ComBler Site").slice(0, 120),
    mode: rawSite.mode === "code" ? "code" : "design",
    palette: palettes[rawSite.palette] ? rawSite.palette : "fresh",
    pages: rawPages.slice(0, 20).map((page, index) => {
      const sections = Array.isArray(page.sections) ? page.sections : [];
      return {
        title: String(page.title || (index === 0 ? "Home" : `Page ${index + 1}`)).slice(0, 120),
        slug: index === 0 ? cleanSlug(page.slug || "home") : cleanSlug(page.slug || page.title || `page-${index + 1}`),
        hero: String(page.hero || page.title || "ComBler Site").slice(0, 180),
        tagline: String(page.tagline || "").slice(0, 420),
        sections: sections.slice(0, 14).map((section) => [
          String(section?.[0] || "Section").slice(0, 160),
          String(section?.[1] || "").slice(0, 1200),
        ]),
      };
    }),
    code: {
      html: String(rawSite.code?.html || "").slice(0, 200000),
      css: String(rawSite.code?.css || "").slice(0, 200000),
      js: String(rawSite.code?.js || "").slice(0, 200000),
    },
    publishedAt: new Date().toISOString(),
  };
}

function sitePath(slug) {
  return path.join(DATA_DIR, `${slug}.json`);
}

function loadSite(slug) {
  const clean = cleanSlug(slug);
  if (memorySites.has(clean)) return memorySites.get(clean);

  const file = sitePath(clean);
  if (!fs.existsSync(file)) return null;
  return JSON.parse(fs.readFileSync(file, "utf8"));
}

function saveSite(site) {
  memorySites.set(site.slug, site);

  try {
    fs.writeFileSync(sitePath(site.slug), JSON.stringify(site, null, 2));
  } catch {
    // Keep the published site live in memory when disk writes are blocked.
  }
}

function slugFromHost(req) {
  const host = String(req.headers.host || "").split(":")[0].toLowerCase();
  const domain = COMBLER_DOMAIN.toLowerCase();

  if (!host.endsWith(`.${domain}`)) return null;

  const slug = host.slice(0, -(domain.length + 1));
  if (!slug || slug === "www" || slug.includes(".")) return null;

  return cleanSlug(slug);
}

function renderWebsite(site, pageSlug = "home") {
  if (site.mode === "code") {
    return `<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>${escapeHtml(site.name)}</title>
    <style>${site.code.css}</style>
  </head>
  <body>
    ${site.code.html}
    <script>${site.code.js}<\/script>
  </body>
</html>`;
  }

  const hero = palettes[site.palette] || palettes.fresh;
  const page = site.pages.find((item) => item.slug === pageSlug) || site.pages[0];
  const sectionHtml = page.sections
    .map(
      ([heading, body]) => `
        <article class="card">
          <h2>${escapeHtml(heading)}</h2>
          <p>${escapeHtml(body)}</p>
        </article>`,
    )
    .join("");
  const nav = site.pages
    .map((item) => `<a href="/site/${site.slug}${item.slug === "home" ? "" : `/${item.slug}`}">${escapeHtml(item.title)}</a>`)
    .join("");

  return `<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>${escapeHtml(site.name)} - ${escapeHtml(page.title)}</title>
    <style>
      * { box-sizing: border-box; }
      body {
        margin: 0;
        color: #17201b;
        background: #f4f6f2;
        font-family: Inter, ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
      }
      nav {
        align-items: center;
        background: white;
        border-bottom: 1px solid #d7ded8;
        display: flex;
        gap: 18px;
        justify-content: space-between;
        padding: 18px 28px;
      }
      nav span {
        display: flex;
        flex-wrap: wrap;
        gap: 12px;
      }
      a {
        color: #0f7a69;
        font-weight: 800;
        text-decoration: none;
      }
      .hero {
        min-height: 430px;
        display: grid;
        align-items: end;
        padding: 56px;
        color: white;
        background: linear-gradient(rgba(19, 28, 23, 0.12), rgba(19, 28, 23, 0.7)), ${hero};
        background-size: cover;
        background-position: center;
      }
      h1 {
        max-width: 920px;
        margin: 0;
        font-size: clamp(42px, 8vw, 92px);
        line-height: 0.96;
        letter-spacing: 0;
        overflow-wrap: anywhere;
      }
      .hero p {
        max-width: 680px;
        margin: 18px 0 0;
        font-size: 20px;
        line-height: 1.55;
      }
      main {
        max-width: 1020px;
        margin: 0 auto;
        padding: 42px 24px 64px;
        display: grid;
        gap: 22px;
      }
      .card {
        background: white;
        border: 1px solid #d7ded8;
        border-radius: 8px;
        padding: 28px;
        box-shadow: 0 14px 36px rgba(23, 32, 27, 0.08);
      }
      h2 {
        margin: 0 0 10px;
        font-size: 28px;
        letter-spacing: 0;
      }
      .card p {
        margin: 0;
        color: #607066;
        font-size: 17px;
        line-height: 1.65;
      }
      footer {
        color: #607066;
        padding: 0 24px 34px;
        text-align: center;
      }
      @media (max-width: 700px) {
        .hero { min-height: 360px; padding: 34px 22px; }
        .hero p { font-size: 18px; }
        main { padding-top: 24px; }
      }
    </style>
  </head>
  <body>
    <nav><strong>${escapeHtml(site.name)}</strong><span>${nav}</span></nav>
    <section class="hero">
      <div>
        <h1>${escapeHtml(page.hero)}</h1>
        <p>${escapeHtml(page.tagline)}</p>
      </div>
    </section>
    <main>${sectionHtml}</main>
    <footer>${escapeHtml(site.slug)}.${escapeHtml(COMBLER_DOMAIN)}</footer>
  </body>
</html>`;
}

function serveStatic(req, res, pathname) {
  const fileName = pathname === "/" ? "index.html" : pathname.slice(1);
  const file = path.join(__dirname, fileName);

  if (!PUBLIC_FILES.has(pathname) || !fs.existsSync(file)) {
    send(res, 404, "Not found");
    return;
  }

  const ext = path.extname(file);
  const type = ext === ".css" ? "text/css; charset=utf-8" : ext === ".js" ? "text/javascript; charset=utf-8" : "text/html; charset=utf-8";
  send(res, 200, fs.readFileSync(file), type);
}

async function handleRequest(req, res) {
  const url = new URL(req.url, PUBLIC_HOST);
  const hostedSlug = slugFromHost(req);

  if (req.method === "GET" && hostedSlug && (url.pathname === "/" || url.pathname === "/index.html")) {
    const site = loadSite(hostedSlug);
    if (!site) {
      send(res, 404, "This ComBler site has not been published yet.");
      return;
    }

    send(res, 200, renderWebsite(site), "text/html; charset=utf-8");
    return;
  }

  if (req.method === "POST" && url.pathname === "/api/publish") {
    try {
      const site = safeSite(JSON.parse(await readBody(req)));
      saveSite(site);
      send(
        res,
        200,
        JSON.stringify({
          ok: true,
          slug: site.slug,
          publicUrl: `${PUBLIC_HOST}/site/${site.slug}`,
          comblerUrl: `https://${site.slug}.${COMBLER_DOMAIN}`,
        }),
        "application/json; charset=utf-8",
      );
    } catch (error) {
      send(res, 400, JSON.stringify({ ok: false, error: error.message }), "application/json; charset=utf-8");
    }
    return;
  }

  const match = url.pathname.match(/^\/site\/([a-z0-9-]+)(?:\/([a-z0-9-]+))?$/);
  if (req.method === "GET" && match) {
    const site = loadSite(match[1]);
    if (!site) {
      send(res, 404, "This ComBler site has not been published yet.");
      return;
    }

    send(res, 200, renderWebsite(site, match[2] || "home"), "text/html; charset=utf-8");
    return;
  }

  if (req.method === "GET") {
    serveStatic(req, res, url.pathname);
    return;
  }

  send(res, 405, "Method not allowed");
}

http.createServer((req, res) => {
  handleRequest(req, res).catch((error) => {
    send(res, 500, `Server error: ${error.message}`);
  });
}).listen(PORT, HOST, () => {
  console.log(`ComBler is running at ${PUBLIC_HOST}`);
});
