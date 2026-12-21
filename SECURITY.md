# Security architecture

The site is static: no server, database, login, admin panel or payments. That removes SQL injection, server
takeover, stolen customer databases and password attacks on the site itself. What remains to protect is below.

## Can someone change the site through Inspect / View Source?

No. Browser tools edit only the visitor's own copy, and the edit disappears on reload. The published site changes
only when someone with write access pushes to the GitHub repository. Front-end code is always readable by visitors,
so right-click or F12 blocking adds no protection and is deliberately not used. **Never put a secret in this code.**

## Layers

| Layer | Protection | Where |
| --- | --- | --- |
| Browser | Content Security Policy: only this site's own scripts run; inline scripts, `eval` and plugins are blocked; only Google Maps may be embedded | `vite.config.ts` |
| Clickjacking | The app refuses to run inside another site's frame | `src/main.tsx` |
| Third parties | Fonts are self-hosted. Google Maps is the only third-party content, in a sandboxed frame | `src/main.tsx`, `ContactSection.tsx` |
| Input | Length limits; React escapes all text; links encode user text | forms, `src/lib/whatsapp.ts` |
| Saved data | Everything read from localStorage is type-checked, clamped and filtered to real product ids | `src/lib/sanitize.ts` |
| Photo upload | JPG/PNG/WebP only, 25 MB and 60 megapixel limits; photos never leave the device | `src/studio/PhotoStudio.tsx` |
| Dependencies | Exact versions in the lockfile, audited on each build; Dependabot proposes updates | `package-lock.json`, `.github/dependabot.yml` |
| Publishing | Actions pinned to commits; npm code runs with read-only access; install scripts disabled | `.github/workflows/deploy.yml` |

## Owner checklist (GitHub and domain accounts)

These accounts are the real keys to the site.

- [ ] Two-factor authentication on GitHub, the email account behind it, and the domain registrar
- [ ] Only trusted people under repository Settings > Collaborators
- [ ] Settings > Advanced Security: Dependabot alerts, secret scanning and push protection on
- [ ] Settings > Rules: block force pushes and deletion of `main`
- [ ] Settings > Pages: **Enforce HTTPS** on
- [ ] Domain: registrar lock and auto-renew on; verify the domain in GitHub account Settings > Pages

## Known limits

- No website can be guaranteed unhackable. This lowers the risk; it does not remove it.
- GitHub Pages cannot send custom HTTP headers. The CSP is therefore a `<meta>` tag, which cannot carry
  `frame-ancestors`, so framing is blocked by script instead. A proxy such as Cloudflare could add real headers.
- `style-src` allows inline styles because the animations need them.
- Denial-of-service protection is whatever GitHub provides.
- Text, photos and front-end code can be copied by anyone who can view them.
- Name, phone, city, note and designs are stored unencrypted in the visitor's own browser.

## Reporting a problem

Use the repository's Security tab if private reporting is enabled. Do not post details in a public issue.
