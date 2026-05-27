ComBler

ComBler is a tiny website builder with a real publish server.

What it includes:
- Sign up screen and dashboard.
- Multiple websites per user.
- Multi-page website builder.
- Design mode for editing pages and sections.
- Code mode for building a site from HTML, CSS, and JavaScript.
- AI builder panel that can generate pages, designs, and coded sites from a prompt.
- Publish server for public site URLs.

How to run it on your computer:
1. Install Node.js if it is not installed.
2. Open a terminal in this folder.
3. Run:
   node server.js
4. Open:
   http://127.0.0.1:4173
5. Build a website and click Publish.
6. Your published website will open at:
   http://127.0.0.1:4173/site/your-site-name

How real public URLs work:
The app shows addresses like https://your-site.combler.local while testing.
For a Render deployment named combler, use:

PUBLIC_HOST=https://combler.onrender.com
COMBLER_DOMAIN=combler.onrender.com

For the real internet, use a domain you own, such as combler.com, then set:

PUBLIC_HOST=https://combler.com
COMBLER_DOMAIN=combler.com

If you own combler.app, use:

PUBLIC_HOST=https://combler.app
COMBLER_DOMAIN=combler.app

Then published sites can be shown as:
https://your-site.combler.com

To make those subdomain URLs work, point wildcard DNS for your domain to the server:
*.combler.com

The server supports both:
https://combler.com/site/your-site
https://your-site.combler.com

Important:
URLs that end with exactly .combler, like https://your-site.combler, are not normal domains unless .combler is an approved top-level domain. A real product should use something like your-site.combler.com, your-site.combler.app, or your-site.combler.site.

AI note:
The included AI builder works as a built-in prompt generator. To use a real hosted AI model, add a server endpoint that calls your model provider and returns updated site JSON.
