# Portfolio backfill

## Personal details

Edit [src/site.config.ts](src/site.config.ts). Empty optional fields stay hidden.

- [ ] Confirm `name`, `tagline` and `description` for the header, homepage and search previews.
- [ ] Confirm `email.user` and `email.domain` form hello@shouryannikam.com. Test the Email button.
- [ ] Check `links.github`, `links.linkedin` and `links.photos`.
- [ ] Write one sentence for `home.intro` about what you build.
- [ ] Put a portrait in `public/portrait.webp` and set `portrait` to `"/portrait.webp"`. Check the crop on Home and About.
- [ ] Write `about.bio` and describe your current focus in `about.now`.
- [ ] Optionally write `about.photographyNote` to introduce the gallery link.
- [ ] Add optional introductions in `projects.intro` and `writing.intro`.

## Projects

- [ ] Create one file per project in `src/content/projects/`. The filename becomes the URL slug. Lower order numbers appear first. The homepage shows the first three by default.
- [ ] Describe the problem, your contribution and the result. Add optional `liveUrl` and `repoUrl` fields when available. Projects publish immediately on deployment.

```markdown
---
title: "Project name"
year: "2026"
desc: "One sentence about the result."
order: 1
---

Project details.
```

## Writing

- [ ] Create one file per article in `src/content/writing/`. Use a lowercase, hyphenated filename ending in .md.
- [ ] Set `draft: false` when ready. Drafts are excluded from the site but remain visible to anyone with repository access.
- [ ] Verify the date. Home shows up to four current-year posts. Earlier years appear in the archive.

```markdown
---
title: "Article title"
date: 2026-12-12
excerpt: "One sentence about the article."
draft: true
---

Article body.
```

## Before publishing

- [ ] Run `pnpm build` and check `pnpm preview` on desktop and mobile. Test links, article pages, the footer and both themes.
- [ ] Check the sitemap and llms.txt for unexpected entries.
- [ ] Review any old URLs that need redirects before deploying.
