const STORE_KEY = "combler-sites-v2";
const OLD_STORE_KEY = "combler-sites-v1";
const API_ROOT = location.protocol === "file:" ? "" : location.origin;
const PUBLIC_HOST = "https://combler.onrender.com";

const palettes = [
  {
    id: "fresh",
    name: "Fresh",
    colors: ["#0f7a69", "#d7a72d", "#f8f6ef"],
    hero: "linear-gradient(135deg, #0f7a69 0%, #2f66b4 54%, #d7a72d 100%)",
  },
  {
    id: "studio",
    name: "Studio",
    colors: ["#17201b", "#cf5b46", "#f4f6f2"],
    hero: "linear-gradient(135deg, #17201b 0%, #cf5b46 58%, #f0c967 100%)",
  },
  {
    id: "bright",
    name: "Bright",
    colors: ["#2f66b4", "#0f7a69", "#ffffff"],
    hero: "linear-gradient(135deg, #2f66b4 0%, #35a6a1 52%, #f4cf61 100%)",
  },
];

const templates = {
  business: {
    title: "Launch Studio",
    tagline: "A sharp one-page site for a service, product, or local brand.",
    sections: [
      ["What We Do", "We turn ideas into clean digital experiences that are simple to understand and easy to share."],
      ["Why People Choose Us", "Fast setup, clear messaging, and a polished public page without needing to touch code."],
    ],
  },
  portfolio: {
    title: "Nova Portfolio",
    tagline: "A focused home for your work, story, and links.",
    sections: [
      ["Selected Work", "Showcase the projects, experiments, and work that best explain what you can do."],
      ["About", "Tell visitors who you are, what you make, and how to reach you."],
    ],
  },
  shop: {
    title: "Corner Goods",
    tagline: "A polished starter site for products, collections, and small brands.",
    sections: [
      ["Featured Collection", "Present your most important items with clear reasons to buy or explore."],
      ["How It Works", "Explain delivery, booking, pricing, or your process in simple steps."],
    ],
  },
};

let state = loadState();
let activeId = state.activeId || state.sites[0]?.id;
let activePanel = state.activePanel || "design";
if (location.hash === "#signup") {
  state.user = null;
  state.view = "signup";
}
if (location.hash === "#dashboard" && state.user) {
  state.view = "dashboard";
}
if (state.user && state.view !== "dashboard" && !sessionStorage.getItem("combler-opened-builder")) {
  state.view = "dashboard";
}
normalizeState();
saveState();

function createId() {
  if (window.crypto?.randomUUID) return window.crypto.randomUUID();
  return `id-${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

function clone(value) {
  if (window.structuredClone) return structuredClone(value);
  return JSON.parse(JSON.stringify(value));
}

function cleanSlug(value) {
  return String(value || "untitled")
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 42) || "untitled";
}

function escapeHtml(value) {
  return String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

function defaultPage(templateId = "business", title = templates.business.title) {
  const template = templates[templateId] || templates.business;
  return {
    id: createId(),
    title,
    slug: cleanSlug(title === template.title ? "home" : title),
    hero: template.title,
    tagline: template.tagline,
    sections: clone(template.sections),
  };
}

function defaultSite() {
  const page = defaultPage("business");
  return {
    id: createId(),
    name: "My First ComBler",
    slug: "my-first-site",
    template: "business",
    palette: "fresh",
    mode: "design",
    pages: [page],
    activePageId: page.id,
    code: starterCode(),
    aiMessages: [
      { role: "ai", text: "Tell me what kind of website you want. I can create pages, write copy, change colors, or switch the site into code mode." },
    ],
    published: false,
    updatedAt: new Date().toISOString(),
  };
}

function starterCode() {
  return {
    html: `<section class="custom-hero">
  <p class="eyebrow">Built with ComBler</p>
  <h1>Your coded website</h1>
  <p>Write HTML, CSS, and JavaScript here to build the whole site from code.</p>
  <button onclick="alert('Hello from your custom site')">Try it</button>
</section>`,
    css: `.custom-hero {
  min-height: 520px;
  display: grid;
  align-content: center;
  gap: 16px;
  padding: 56px;
  color: white;
  background: linear-gradient(135deg, #17201b, #0f7a69 58%, #d7a72d);
}
.custom-hero h1 {
  max-width: 820px;
  margin: 0;
  font-size: clamp(44px, 8vw, 96px);
  line-height: 0.96;
}
.custom-hero p {
  max-width: 620px;
  margin: 0;
  font-size: 19px;
  line-height: 1.55;
}
.custom-hero button {
  width: fit-content;
  border: 0;
  border-radius: 8px;
  padding: 12px 16px;
  font-weight: 800;
}`,
    js: `console.log("ComBler custom code loaded");`,
  };
}

function loadState() {
  const saved = localStorage.getItem(STORE_KEY);
  if (saved) {
    try {
      return JSON.parse(saved);
    } catch {
      localStorage.removeItem(STORE_KEY);
    }
  }

  const oldSaved = localStorage.getItem(OLD_STORE_KEY);
  if (oldSaved) {
    try {
      const oldState = JSON.parse(oldSaved);
      return migrateOldState(oldState);
    } catch {
      localStorage.removeItem(OLD_STORE_KEY);
    }
  }

  const site = defaultSite();
  return { user: null, view: "signup", activeId: site.id, activePanel: "design", sites: [site] };
}

function migrateOldState(oldState) {
  const sites = (oldState.sites || []).map((site) => {
    const page = {
      id: createId(),
      title: "Home",
      slug: "home",
      hero: site.title || "ComBler Site",
      tagline: site.tagline || "",
      sections: Array.isArray(site.sections) ? site.sections : [],
    };

    return {
      ...defaultSite(),
      ...site,
      mode: "design",
      pages: [page],
      activePageId: page.id,
      code: starterCode(),
      aiMessages: [
        { role: "ai", text: "I upgraded this site to the new ComBler builder. Ask me to add pages, sections, code, or a new design." },
      ],
    };
  });

  const fallback = defaultSite();
  return {
    user: null,
    view: "signup",
    activeId: oldState.activeId || sites[0]?.id || fallback.id,
    activePanel: "design",
    sites: sites.length ? sites : [fallback],
  };
}

function normalizeState() {
  if (!state.sites?.length) state.sites = [defaultSite()];
  state.sites.forEach((site) => {
    if (!site.pages?.length) {
      const page = defaultPage(site.template || "business");
      page.hero = site.title || page.hero;
      page.tagline = site.tagline || page.tagline;
      page.sections = site.sections || page.sections;
      site.pages = [page];
      site.activePageId = page.id;
    }

    site.mode ||= "design";
    site.code ||= starterCode();
    site.palette ||= "fresh";
    site.slug = cleanSlug(site.slug || site.name);
    site.aiMessages ||= [{ role: "ai", text: "What should we build next?" }];

    if (site.publicUrl?.includes("127.0.0.1") || site.publicUrl?.includes("localhost")) {
      site.publicUrl = publicSiteUrl(site);
    }
  });
}

function saveState() {
  state.activeId = activeId;
  state.activePanel = activePanel;
  localStorage.setItem(STORE_KEY, JSON.stringify(state));
}

function activeSite() {
  return state.sites.find((site) => site.id === activeId) || state.sites[0];
}

function activePage(site = activeSite()) {
  return site.pages.find((page) => page.id === site.activePageId) || site.pages[0];
}

function publicSiteUrl(site) {
  return `${PUBLIC_HOST}/site/${site.slug}`;
}

function pageUrl(site, page) {
  const base = publicSiteUrl(site);
  return page.slug === "home" ? base : `${base}/${page.slug}`;
}

function updateSite(patch) {
  const next = { ...patch, updatedAt: new Date().toISOString() };
  if (!Object.prototype.hasOwnProperty.call(patch, "published")) {
    next.published = false;
  }
  Object.assign(activeSite(), next);
  saveState();
  render();
}

function updatePage(patch) {
  Object.assign(activePage(), patch);
  activeSite().updatedAt = new Date().toISOString();
  activeSite().published = false;
  saveState();
  render();
}

function createSite() {
  const site = defaultSite();
  const count = state.sites.length + 1;
  site.name = `New ComBler ${count}`;
  site.slug = `new-combler-${count}`;
  state.sites.unshift(site);
  activeId = site.id;
  state.view = "builder";
  sessionStorage.setItem("combler-opened-builder", "true");
  saveState();
  render();
}

function deleteSite() {
  if (state.sites.length === 1) return;
  state.sites = state.sites.filter((site) => site.id !== activeId);
  activeId = state.sites[0].id;
  state.view = "dashboard";
  saveState();
  render();
}

function addPage() {
  const site = activeSite();
  const next = site.pages.length + 1;
  const page = defaultPage(site.template || "business", `Page ${next}`);
  page.hero = `Page ${next}`;
  page.tagline = "Design this page with sections, copy, code, or help from AI.";
  page.sections = [["New Page Section", "Add content for this page here."]];
  site.pages.push(page);
  site.activePageId = page.id;
  site.published = false;
  saveState();
  render();
}

function deletePage() {
  const site = activeSite();
  if (site.pages.length === 1) return;
  site.pages = site.pages.filter((page) => page.id !== site.activePageId);
  site.activePageId = site.pages[0].id;
  site.published = false;
  saveState();
  render();
}

function applyTemplate(templateId) {
  const template = templates[templateId] || templates.business;
  const page = activePage();
  updateSite({ template: templateId });
  Object.assign(page, {
    hero: template.title,
    tagline: template.tagline,
    sections: clone(template.sections),
  });
  saveState();
  render();
}

function renderDesignSite(site) {
  const palette = palettes.find((item) => item.id === site.palette) || palettes[0];
  const nav = site.pages
    .map((page) => `<a href="${page.slug === "home" ? "#" : `#${page.slug}`}">${escapeHtml(page.title)}</a>`)
    .join("");
  const page = activePage(site);

  return `
    <article class="canvas" style="--hero-image:${palette.hero}">
      <nav class="site-nav"><strong>${escapeHtml(site.name)}</strong><span>${nav}</span></nav>
      <section class="preview-hero">
        <div>
          <h2>${escapeHtml(page.hero)}</h2>
          <p>${escapeHtml(page.tagline)}</p>
        </div>
      </section>
      <section class="preview-body">
        ${page.sections.map(([heading, body]) => `
          <article class="preview-card">
            <h3>${escapeHtml(heading)}</h3>
            <p>${escapeHtml(body)}</p>
          </article>
        `).join("")}
      </section>
    </article>
  `;
}

function renderCodeSite(site) {
  return `
    <article class="canvas custom-preview">
      <style>${site.code.css}</style>
      ${site.code.html}
      <script type="text/plain">${escapeHtml(site.code.js)}</script>
    </article>
  `;
}

function websiteHtml(site) {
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

  const palette = palettes.find((item) => item.id === site.palette) || palettes[0];
  const nav = site.pages
    .map((page) => `<a href="${page.slug === "home" ? "index.html" : `${page.slug}.html`}">${escapeHtml(page.title)}</a>`)
    .join("");
  const page = activePage(site);
  const sections = page.sections.map(([heading, body]) => `<article class="card"><h2>${escapeHtml(heading)}</h2><p>${escapeHtml(body)}</p></article>`).join("");

  return `<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>${escapeHtml(site.name)} - ${escapeHtml(page.title)}</title>
    <style>
      *{box-sizing:border-box}body{margin:0;color:#17201b;background:#f4f6f2;font-family:Inter,ui-sans-serif,system-ui,-apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif}
      nav{display:flex;gap:18px;justify-content:space-between;align-items:center;padding:18px 28px;background:white;border-bottom:1px solid #d7ded8}nav span{display:flex;gap:12px;flex-wrap:wrap}a{color:#0f7a69;font-weight:800;text-decoration:none}
      .hero{min-height:430px;display:grid;align-items:end;padding:56px;color:white;background:linear-gradient(rgba(19,28,23,.12),rgba(19,28,23,.7)),${palette.hero};background-size:cover;background-position:center}
      h1{max-width:920px;margin:0;font-size:clamp(42px,8vw,92px);line-height:.96;letter-spacing:0;overflow-wrap:anywhere}.hero p{max-width:680px;margin:18px 0 0;font-size:20px;line-height:1.55}
      main{max-width:1020px;margin:0 auto;padding:42px 24px 64px;display:grid;gap:22px}.card{background:white;border:1px solid #d7ded8;border-radius:8px;padding:28px;box-shadow:0 14px 36px rgba(23,32,27,.08)}
      h2{margin:0 0 10px;font-size:28px}.card p{margin:0;color:#607066;font-size:17px;line-height:1.65}
    </style>
  </head>
  <body>
    <nav><strong>${escapeHtml(site.name)}</strong><span>${nav}</span></nav>
    <section class="hero"><div><h1>${escapeHtml(page.hero)}</h1><p>${escapeHtml(page.tagline)}</p></div></section>
    <main>${sections}</main>
  </body>
</html>`;
}

function downloadWebsite() {
  const site = activeSite();
  const blob = new Blob([websiteHtml(site)], { type: "text/html" });
  const link = document.createElement("a");
  link.href = URL.createObjectURL(blob);
  link.download = `${site.slug || "combler-site"}.html`;
  document.body.append(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(link.href);
}

async function publishOnline() {
  const site = activeSite();
  if (!API_ROOT) {
    downloadWebsite();
    alert("This builder is open as a file, so I downloaded the website instead. Run the ComBler server to publish hosted URLs.");
    return;
  }

  const response = await fetch(`${API_ROOT}/api/publish`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(site),
  });

  if (!response.ok) {
    alert("Publish did not work yet. Make sure the ComBler server is running.");
    return;
  }

  updateSite({ published: true, publicUrl: publicSiteUrl(site) });
}

function aiBuild(prompt) {
  const site = activeSite();
  const lower = prompt.toLowerCase();
  const brand = prompt.match(/(?:called|named|for)\s+([a-z0-9 ]+)/i)?.[1]?.trim() || site.name;
  const wantsCode = lower.includes("code") || lower.includes("custom") || lower.includes("app") || lower.includes("interactive");
  const wantsShop = lower.includes("shop") || lower.includes("store") || lower.includes("product");
  const wantsPortfolio = lower.includes("portfolio") || lower.includes("artist") || lower.includes("designer");
  const wantsPages = lower.includes("pages") || lower.includes("about") || lower.includes("contact") || lower.includes("services");
  const palette = lower.includes("bright") ? "bright" : lower.includes("dark") || lower.includes("bold") ? "studio" : wantsShop ? "bright" : "fresh";
  const templateId = wantsShop ? "shop" : wantsPortfolio ? "portfolio" : "business";
  const template = templates[templateId];

  site.name = brand.replace(/\s+/g, " ").replace(/\b\w/g, (letter) => letter.toUpperCase());
  site.slug = cleanSlug(site.name);
  site.palette = palette;
  site.template = templateId;
  site.mode = wantsCode ? "code" : "design";

  if (wantsCode) {
    site.code = {
      html: `<main class="ai-site">
  <section class="hero-block">
    <p>AI-built ComBler site</p>
    <h1>${escapeHtml(site.name)}</h1>
    <span>${escapeHtml(prompt)}</span>
    <button id="cta">Start exploring</button>
  </section>
  <section class="feature-grid">
    <article><h2>Fast</h2><p>Built from your prompt with a clean coded layout.</p></article>
    <article><h2>Flexible</h2><p>Edit the HTML, CSS, and JavaScript directly.</p></article>
    <article><h2>Publishable</h2><p>Send it live through ComBler when you are ready.</p></article>
  </section>
</main>`,
      css: `.ai-site{min-height:100vh;background:#f4f6f2;color:#17201b;font-family:Inter,system-ui,sans-serif}.hero-block{min-height:520px;display:grid;align-content:center;gap:16px;padding:56px;color:white;background:linear-gradient(135deg,#17201b,#0f7a69 55%,#d7a72d)}.hero-block h1{max-width:860px;margin:0;font-size:clamp(44px,8vw,96px);line-height:.95}.hero-block p,.hero-block span{max-width:680px;margin:0;font-size:19px;line-height:1.55}.hero-block button{width:fit-content;border:0;border-radius:8px;padding:13px 18px;font-weight:850}.feature-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:18px;padding:28px}.feature-grid article{background:white;border:1px solid #d7ded8;border-radius:8px;padding:24px}@media(max-width:760px){.feature-grid{grid-template-columns:1fr}.hero-block{padding:34px 22px}}`,
      js: `document.querySelector("#cta")?.addEventListener("click", () => {
  alert("Keep building this with the ComBler AI panel.");
});`,
    };
  } else {
    const home = {
      id: site.pages[0]?.id || createId(),
      title: "Home",
      slug: "home",
      hero: site.name,
      tagline: template.tagline,
      sections: [
        ["Built From Your Prompt", `ComBler shaped this site around: "${prompt}".`],
        [template.sections[0][0], template.sections[0][1]],
      ],
    };
    site.pages = [home];

    if (wantsPages) {
      site.pages.push(
        {
          id: createId(),
          title: "About",
          slug: "about",
          hero: `About ${site.name}`,
          tagline: "A page for the story, mission, and details behind the project.",
          sections: [["Our Story", "Use this page to explain what makes the website, person, or business worth remembering."]],
        },
        {
          id: createId(),
          title: "Contact",
          slug: "contact",
          hero: "Contact",
          tagline: "Make it easy for visitors to reach you.",
          sections: [["Get In Touch", "Add email, social links, booking instructions, or a simple contact callout."]],
        },
      );
    }

    site.activePageId = home.id;
  }

  site.aiMessages.push({ role: "user", text: prompt });
  site.aiMessages.push({ role: "ai", text: wantsCode ? "I built a coded site for you. Open the Code panel to edit the HTML, CSS, and JavaScript." : "I designed the site and added pages/content from your prompt. Ask me to add another page, rewrite copy, or switch to code." });
  site.published = false;
  saveState();
  render();
}

function renderAuth() {
  document.body.innerHTML = `<main id="app"></main>`;
  document.querySelector("#app").innerHTML = `
    <section class="auth-screen">
      <div class="auth-copy">
        <div class="brand"><div class="mark">CB</div><div><h1>ComBler</h1><span>Build websites with design, code, and AI.</span></div></div>
        <h2>Create and publish websites from a dashboard.</h2>
        <p>Sign up to manage sites, create pages, code from scratch, and keep building with the AI panel.</p>
      </div>
      <form class="auth-card" data-auth>
        <h2>Sign up</h2>
        <label>Name<input id="signup-name" required placeholder="Your name" /></label>
        <label>Email<input id="signup-email" required type="email" placeholder="you@example.com" /></label>
        <label>Password<input id="signup-password" required type="password" placeholder="At least 6 characters" /></label>
        <button class="button primary">Create dashboard</button>
        <button class="button secondary" type="button" data-demo>Continue as demo user</button>
      </form>
    </section>
  `;

  document.querySelector("[data-auth]").addEventListener("submit", (event) => {
    event.preventDefault();
    state.user = {
      name: document.querySelector("#signup-name").value || "ComBler User",
      email: document.querySelector("#signup-email").value || "demo@combler.app",
    };
    state.view = "dashboard";
    saveState();
    render();
  });

  document.querySelector("[data-demo]").addEventListener("click", () => {
    state.user = { name: "Demo User", email: "demo@combler.app" };
    state.view = "dashboard";
    saveState();
    render();
  });
}

function renderDashboard() {
  document.body.innerHTML = `<main id="app"></main>`;
  document.querySelector("#app").innerHTML = `
    <div class="dashboard">
      <header class="dash-header">
        <div class="brand"><div class="mark">CB</div><div><h1>ComBler</h1><span>${escapeHtml(state.user?.email || "Dashboard")}</span></div></div>
        <div class="actions">
          <button class="button secondary" data-action="signout">Sign out</button>
          <button class="button primary" data-action="create">+ New website</button>
        </div>
      </header>
      <section class="dash-hero">
        <h2>Your websites</h2>
        <p>Manage every ComBler site, open the builder, or publish updates.</p>
      </section>
      <section class="site-grid">
        ${state.sites.map((site) => `
          <article class="site-card">
            <div>
              <strong>${escapeHtml(site.name)}</strong>
              <span>${escapeHtml(publicSiteUrl(site))}</span>
            </div>
            <p>${site.pages.length} page${site.pages.length === 1 ? "" : "s"} · ${site.mode === "code" ? "Code" : "Design"} mode</p>
            <button class="button secondary" data-open-site="${site.id}">Open builder</button>
          </article>
        `).join("")}
      </section>
    </div>
  `;

  document.querySelector("[data-action='create']").addEventListener("click", createSite);
  document.querySelector("[data-action='signout']").addEventListener("click", () => {
    state.user = null;
    state.view = "signup";
    saveState();
    render();
  });
  document.querySelectorAll("[data-open-site]").forEach((button) => {
    button.addEventListener("click", () => {
      activeId = button.dataset.openSite;
      state.view = "builder";
      sessionStorage.setItem("combler-opened-builder", "true");
      saveState();
      render();
    });
  });
}

function renderBuilder() {
  const site = activeSite();
  const page = activePage(site);

  document.body.innerHTML = `<main id="app"></main>`;
  document.querySelector("#app").innerHTML = `
    <div class="builder-shell">
      <aside class="sidebar">
        <div class="brand"><div class="mark">CB</div><div><h1>ComBler</h1><span>${escapeHtml(state.user?.name || "Builder")}</span></div></div>
        <button class="button secondary" data-action="dashboard">Dashboard</button>
        <button class="button secondary" data-action="signout">Sign out</button>
        <button class="button primary" data-action="create">+ New website</button>
        <div class="section-title"><h2>Builder tools</h2></div>
        <div class="tool-list">
          ${["design", "pages", "code", "ai"].map((panel) => `
            <button class="tool-item ${activePanel === panel ? "active" : ""}" data-panel="${panel}">
              ${panel === "ai" ? "AI Builder" : panel[0].toUpperCase() + panel.slice(1)}
            </button>
          `).join("")}
        </div>
        <div class="section-title"><h2>Websites</h2><span class="tiny">${state.sites.length}</span></div>
        <div class="site-list">
          ${state.sites.map((item) => `
            <button class="site-item ${item.id === activeId ? "active" : ""}" data-site-id="${item.id}">
              <strong>${escapeHtml(item.name)}</strong>
              <span>${escapeHtml(publicSiteUrl(item))}</span>
            </button>
          `).join("")}
        </div>
      </aside>

      <section class="workspace">
        <header class="topbar">
          <div class="address">
            <b class="status ${site.published ? "live" : "draft"}">${site.published ? "Live" : "Draft"}</b>
            <span>${escapeHtml(publicSiteUrl(site))}</span>
          </div>
          <div class="tabs">
            ${["design", "pages", "code", "ai"].map((panel) => `<button class="${activePanel === panel ? "active" : ""}" data-panel="${panel}">${panel}</button>`).join("")}
          </div>
          <div class="actions">
            <button class="button secondary" data-action="download">Download</button>
            <button class="button primary" data-action="publish">Publish</button>
          </div>
        </header>
        <div class="canvas-wrap">${site.mode === "code" ? renderCodeSite(site) : renderDesignSite(site)}</div>
      </section>

      <aside class="inspector">
        ${renderPanel(site, page)}
      </aside>
    </div>
  `;

  wireBuilderEvents();
}

function renderPanel(site, page) {
  if (activePanel === "pages") {
    return `
      <h2>Pages</h2>
      <div class="page-list">
        ${site.pages.map((item) => `
          <button class="page-item ${item.id === site.activePageId ? "active" : ""}" data-page-id="${item.id}">
            <strong>${escapeHtml(item.title)}</strong><span>/${escapeHtml(item.slug)}</span>
          </button>
        `).join("")}
      </div>
      <div class="row">
        <button class="button secondary" data-action="add-page">+ Page</button>
        <button class="button danger" data-action="delete-page" ${site.pages.length === 1 ? "disabled" : ""}>Delete page</button>
      </div>
      <div class="field"><label>Page title</label><input id="page-title" value="${escapeHtml(page.title)}" /></div>
      <div class="field"><label>Page URL</label><input id="page-slug" value="${escapeHtml(page.slug)}" /></div>
    `;
  }

  if (activePanel === "code") {
    return `
      <h2>Code website</h2>
      <div class="segmented">
        <button class="${site.mode === "design" ? "active" : ""}" data-mode="design">Design</button>
        <button class="${site.mode === "code" ? "active" : ""}" data-mode="code">Code</button>
      </div>
      <div class="field"><label>HTML</label><textarea class="code-input" id="code-html">${escapeHtml(site.code.html)}</textarea></div>
      <div class="field"><label>CSS</label><textarea class="code-input" id="code-css">${escapeHtml(site.code.css)}</textarea></div>
      <div class="field"><label>JavaScript</label><textarea class="code-input" id="code-js">${escapeHtml(site.code.js)}</textarea></div>
    `;
  }

  if (activePanel === "ai") {
    return `
      <h2>AI Builder</h2>
      <div class="chat-log">
        ${site.aiMessages.map((message) => `<div class="chat ${message.role}"><b>${message.role === "ai" ? "ComBler AI" : "You"}</b><p>${escapeHtml(message.text)}</p></div>`).join("")}
      </div>
      <form class="ai-form">
        <textarea id="ai-prompt" placeholder="Example: Build a 3 page website for a bakery with a menu and contact page"></textarea>
        <button class="button primary">Build with AI</button>
      </form>
    `;
  }

  return `
    <h2>Edit website</h2>
    <div class="field"><label>Site name</label><input id="site-name" value="${escapeHtml(site.name)}" /></div>
    <div class="field"><label>Site URL</label><input id="slug" value="${escapeHtml(site.slug)}" /><div class="tiny">${escapeHtml(publicSiteUrl(site))}</div></div>
    <div class="field"><label>Template</label><select id="template">${Object.keys(templates).map((id) => `<option value="${id}" ${site.template === id ? "selected" : ""}>${id[0].toUpperCase() + id.slice(1)}</option>`).join("")}</select></div>
    <div class="field"><label>Page hero</label><input id="page-hero" value="${escapeHtml(page.hero)}" /></div>
    <div class="field"><label>Intro text</label><textarea id="page-tagline">${escapeHtml(page.tagline)}</textarea></div>
    <div class="field"><label>Colors</label><div class="palette-row">${palettes.map((item) => `<button class="palette ${item.id === site.palette ? "active" : ""}" data-palette="${item.id}"><span class="swatches">${item.colors.map((color) => `<i style="background:${color}"></i>`).join("")}</span><span class="tiny">${item.name}</span></button>`).join("")}</div></div>
    ${page.sections.map(([heading, body], index) => `
      <div class="field"><label>Section ${index + 1} heading</label><input data-section-heading="${index}" value="${escapeHtml(heading)}" /></div>
      <div class="field"><label>Section ${index + 1} text</label><textarea data-section-body="${index}">${escapeHtml(body)}</textarea></div>
    `).join("")}
    <div class="row">
      <button class="button secondary" data-action="add-section">+ Section</button>
      <button class="button danger" data-action="delete">Delete site</button>
    </div>
    ${site.published ? `<div class="published-box"><strong>Published</strong><a href="${escapeHtml(publicSiteUrl(site))}">${escapeHtml(publicSiteUrl(site))}</a></div>` : `<div class="empty">Publish when the site is ready.</div>`}
  `;
}

function wireBuilderEvents() {
  const site = activeSite();

  document.querySelector("[data-action='dashboard']").addEventListener("click", () => {
    state.view = "dashboard";
    sessionStorage.removeItem("combler-opened-builder");
    saveState();
    render();
  });
  document.querySelector("[data-action='signout']").addEventListener("click", () => {
    state.user = null;
    state.view = "signup";
    saveState();
    render();
  });
  document.querySelector("[data-action='create']").addEventListener("click", createSite);
  document.querySelector("[data-action='publish']").addEventListener("click", publishOnline);
  document.querySelector("[data-action='download']").addEventListener("click", downloadWebsite);

  document.querySelectorAll("[data-site-id]").forEach((button) => {
    button.addEventListener("click", () => {
      activeId = button.dataset.siteId;
      saveState();
      render();
    });
  });

  document.querySelectorAll("[data-panel]").forEach((button) => {
    button.addEventListener("click", () => {
      activePanel = button.dataset.panel;
      saveState();
      render();
    });
  });

  document.querySelectorAll("[data-page-id]").forEach((button) => {
    button.addEventListener("click", () => {
      site.activePageId = button.dataset.pageId;
      saveState();
      render();
    });
  });

  document.querySelector("[data-action='add-page']")?.addEventListener("click", addPage);
  document.querySelector("[data-action='delete-page']")?.addEventListener("click", deletePage);
  document.querySelector("[data-action='delete']")?.addEventListener("click", deleteSite);
  document.querySelector("[data-action='add-section']")?.addEventListener("click", () => {
    const page = activePage();
    page.sections.push(["New Section", "Add the next important detail here."]);
    updatePage({ sections: page.sections });
  });

  document.querySelector("#site-name")?.addEventListener("change", (event) => updateSite({ name: event.target.value }));
  document.querySelector("#slug")?.addEventListener("change", (event) => updateSite({ slug: cleanSlug(event.target.value) }));
  document.querySelector("#template")?.addEventListener("change", (event) => applyTemplate(event.target.value));
  document.querySelector("#page-hero")?.addEventListener("change", (event) => updatePage({ hero: event.target.value }));
  document.querySelector("#page-tagline")?.addEventListener("change", (event) => updatePage({ tagline: event.target.value }));
  document.querySelector("#page-title")?.addEventListener("change", (event) => updatePage({ title: event.target.value }));
  document.querySelector("#page-slug")?.addEventListener("change", (event) => updatePage({ slug: cleanSlug(event.target.value) }));

  document.querySelectorAll("[data-palette]").forEach((button) => {
    button.addEventListener("click", () => updateSite({ palette: button.dataset.palette }));
  });

  document.querySelectorAll("[data-mode]").forEach((button) => {
    button.addEventListener("click", () => updateSite({ mode: button.dataset.mode }));
  });

  document.querySelector("#code-html")?.addEventListener("change", (event) => updateSite({ code: { ...site.code, html: event.target.value }, mode: "code" }));
  document.querySelector("#code-css")?.addEventListener("change", (event) => updateSite({ code: { ...site.code, css: event.target.value }, mode: "code" }));
  document.querySelector("#code-js")?.addEventListener("change", (event) => updateSite({ code: { ...site.code, js: event.target.value }, mode: "code" }));

  document.querySelectorAll("[data-section-heading]").forEach((input) => {
    input.addEventListener("change", (event) => {
      const page = activePage();
      page.sections[Number(input.dataset.sectionHeading)][0] = event.target.value;
      updatePage({ sections: page.sections });
    });
  });

  document.querySelectorAll("[data-section-body]").forEach((textarea) => {
    textarea.addEventListener("change", (event) => {
      const page = activePage();
      page.sections[Number(textarea.dataset.sectionBody)][1] = event.target.value;
      updatePage({ sections: page.sections });
    });
  });

  document.querySelector(".ai-form")?.addEventListener("submit", (event) => {
    event.preventDefault();
    const prompt = document.querySelector("#ai-prompt").value.trim();
    if (prompt) aiBuild(prompt);
  });
}

function render() {
  if (!state.user) {
    renderAuth();
    return;
  }

  if (state.view === "dashboard") {
    renderDashboard();
    return;
  }

  renderBuilder();
}

window.addEventListener("hashchange", render);
render();
