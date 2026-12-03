# Astro Starter Kit: Blog

```sh
npm create astro@latest -- --template blog
```

> 🧑‍🚀 **Seasoned astronaut?** Delete this file. Have fun!

Features:

- ✅ Minimal styling (make it your own!)
- ✅ 100/100 Lighthouse performance
- ✅ SEO-friendly with canonical URLs and Open Graph data
- ✅ Sitemap support
- ✅ RSS Feed support
- ✅ Markdown & MDX support

## 🚀 Project Structure

Inside of your Astro project, you'll see the following folders and files:

```text
├── public/
├── src/
│   ├── components/
│   ├── content/
│   ├── layouts/
│   └── pages/
├── astro.config.mjs
├── README.md
├── package.json
└── tsconfig.json
```

Astro looks for `.astro` or `.md` files in the `src/pages/` directory. Each page is exposed as a route based on its file name.

There's nothing special about `src/components/`, but that's where we like to put any Astro/React/Vue/Svelte/Preact components.

The `src/content/` directory contains "collections" of related Markdown and MDX documents. Use `getCollection()` to retrieve posts from `src/content/blog/`, and type-check your frontmatter using an optional schema. See [Astro's Content Collections docs](https://docs.astro.build/en/guides/content-collections/) to learn more.

Any static assets, like images, can be placed in the `public/` directory.
Project images referenced as `/img/...` in `src/content/data/projects.json`
belong in `public/img/`. Keep `src/assets/img/profile.webp` for the
`BaseHead.astro` import; other project images do not need source-folder copies.
The work grid lists featured projects first, with newest projects first within
each group.

## Project case studies

Edit `src/content/data/projects.json` to publish a case study. Set `casestudy`
to `true` and add a permanent `slug`, `theProblem` and `theSolution`. `theChallenges` and
`theResults` are optional; omitted sections are not rendered. For example,
add these fields to an existing project:

```json
{
  "casestudy": true,
  "slug": "permanent-project-name",
  "theProblem": "Describe the client's problem and requirements.",
  "theSolution": "Explain your contribution and technical decisions.",
  "theChallenges": "Describe the challenges you addressed.",
  "theResults": "Describe genuine outcomes without inventing metrics."
}
```

The page reuses the project's `title`, `description`, `image`, `technologies`,
category, date, and external links. Content fields are plain text; separate
paragraphs with `\n\n`. No HTML or Markdown is required.

Pages use `/work/<slug>/`. Slugs must contain lowercase letters, numbers and
single hyphens between words. Essenta's `essenta-partners` slug keeps its page at
`/work/essenta-partners/`, even if the title changes. Keep published slugs stable;
changing an existing slug requires a redirect from the old URL.
A `false` or omitted `casestudy` flag
creates no case-study page, card link, or sitemap entry. Project cards show a
“View case study” button when enabled; otherwise their button opens the live
site. This applies to both the work grid and the homepage's featured cards.
The live-site link remains available on each case-study page.
Incomplete enabled studies, conflicting published slugs, duplicate project IDs,
missing local images, and external links using protocols other than HTTP(S)
fail the build explicitly.

Optional case-study fields:

- `imageAlt`: a meaningful description of the hero image; also used on project cards.
- `role`: your contribution, displayed under "My role".
- `collaboration`: plain-text credits for collaborators, added only when confirmed.
- `screenshots`: an array of objects with `image` and descriptive `alt` text,
  plus an optional `caption`. For example:
  `{ "image": "/img/project-editor.webp", "alt": "The page editor with reorderable content modules", "caption": "Flexible content editing" }`.
  Save genuine screenshots before adding their entries; omit the array if none are available.

Project and screenshot image paths must be root-relative URLs to files in `public/`.
Use canonical paths without `..`, URL encoding, query strings or fragments.
Supported formats are `.avif`, `.gif`, `.jpeg`, `.jpg`, `.png` and `.webp`.
The case-study template imports these originals into Astro's image pipeline to
generate responsive WebP variants and intrinsic dimensions without duplicate
source-folder images. Hero images load eagerly; gallery images are lazy-loaded.
Do not invent metrics, testimonials or credits. Each page ends with an email
contact link, and card actions remain accessible with a keyboard and on touchscreens.

Run `npx playwright test tests/projects.spec.ts tests/structured-data.spec.ts --project=chromium`
to validate project data, generated pages, responsive images, and styled
keyboard/touch navigation.

## 🧞 Commands

All commands are run from the root of the project, from a terminal:

| Command                   | Action                                           |
| :------------------------ | :----------------------------------------------- |
| `npm install`             | Installs dependencies                            |
| `npm run dev`             | Starts local dev server at `localhost:4321`      |
| `npm run build`           | Build your production site to `./dist/`          |
| `npm run preview`         | Preview your build locally, before deploying     |
| `npm run astro ...`       | Run CLI commands like `astro add`, `astro check` |
| `npm run astro -- --help` | Get help using the Astro CLI                     |

## 👀 Want to learn more?

Check out [our documentation](https://docs.astro.build) or jump into our [Discord server](https://astro.build/chat).

## CO2 sidebar tests

Run `npm run build`, then
`npx playwright test tests/co2.spec.ts --project=chromium`.
Playwright starts a local production preview automatically.
The tests cover network loads, fully cached loads (zero transferred bytes),
unavailable timing data, and click-outside dismissal. Cached loads can display
`0.00 g` because the estimate measures transferred bytes, not the energy used to
render the page.

## Structured data

`src/components/SEO.astro` owns the shared Person identity, using the site's
`#person` identifier and the real social profiles linked in the footer.
Keep those profiles consistent when updating either component.
Pages render JSON-LD through `MainLayout.astro`'s `head` slot: Person on the
homepage and about page, CollectionPage for work, and BlogPosting for articles.
Articles reference the same person as author and publisher; modification dates
fall back to publication dates when no update is recorded.

Run `npx playwright test tests/structured-data.spec.ts --project=chromium`.
These tests build into a temporary directory and check the rendered JSON-LD.

The blog index has its own title and description. Regular pages use the
`website` Open Graph type; blog posts use `article` and share their `heroImage`
in Open Graph and Twitter metadata, falling back to the profile image when
absent. `BlogPost.astro` renders the article's H1 and header before its content;
start Markdown sections at `##` rather than repeating the title as another H1.
The same tests check page metadata and article heading structure.

## Credit

This theme is based off of the lovely [Bear Blog](https://github.com/HermanMartinus/bearblog/).

## Reviewed affiliate content

This remains a static Astro Markdown/MDX blog. The existing npm lockfile, SCSS,
layouts, canonical metadata, structured data, sitemap and GitHub Pages deployment
are retained. No AI service, credentials, scheduled publishing or new dependencies
are required.

### Configuration and rendering

`src/config/affiliate.ts` is the only location for `KINSTA_AFFILIATE_URL`.
Change that value centrally rather than pasting tracking URLs into articles.
Set `affiliate: "kinsta"` in Markdown frontmatter to render
`AffiliateDisclosure.astro` before the article and `KinstaCTA.astro` after it.
The CTA uses `rel="sponsored nofollow"` and includes a local disclosure, so it
can also be reused in MDX. Always retain the article-level disclosure.
Do not put raw affiliate links in Markdown or enable affiliate CTAs without metadata.
In MDX the CTA accepts a `text` prop, for example
`<KinstaCTA text="Explore Kinsta WordPress hosting" />` after importing the component.
Promotional wording such as a free-month offer must only be used after checking
current official eligibility and terms; the default intentionally makes no offer.
Unrelated posts have no CTA or disclosure added.

### Opportunity research and AI-assisted drafts

1. **Research:** Run `npm run content -- audit`, then `npm run content -- opportunities`.
   Edit `content/opportunities.json` to
   maintain the backlog: intent, audience, reader outcome, outline, internal links,
   candidate official sources and conversion fit. Priorities are editorial
   hypotheses, not fabricated traffic/search-volume estimates. Check actual search
   results and existing content for duplication before commissioning an article.
   Run `npm run content -- research wordpress-migration-planning` to see source
   starting points and up to three topic-overlap-based internal-link suggestions.
   Longer existing articles are preferred, drafts/self-links excluded, and short
   articles flagged. Scores are not claims of editorial quality: read every
   suggestion and omit irrelevant links. No links are inserted automatically.
   Opportunities marked `action: "update"` must improve their `existingSlug`;
   the draft command refuses to create a competing article.
2. **Brief:** Run `npm run content -- brief wordpress-migration-planning`.
   Give the resulting brief to your chosen AI assistant along with current,
   verified source excerpts. This is deliberately provider-neutral and does not
   send repository content to a service. The command does not call an AI API.
3. **Draft:** Save only the generated Markdown body to a local file outside the repository,
   then run `npm run content -- draft wordpress-migration-planning /absolute/path/to/body.txt`.
   This creates a new Markdown file, never overwrites existing work, and always
   sets `draft: true` and `aiGenerated: true`. Only add `--affiliate` when a
   Kinsta recommendation is justified; that explicitly opts into `affiliate: "kinsta"`,
   which adds the visible disclosure and CTA at render time.
   Frontmatter title/description and the filename supply the suggested meta
   title, description and URL slug; the brief also labels those suggestions.
   Inspect AI output as untrusted input; never execute generated commands or imports.
4. **Quality control:** Edit for original reader value, balanced alternatives, limitations and intent.
   Verify **every** factual claim against current official sources, preferably
   official Kinsta pages for Kinsta claims. Add inline citations close to claims.
   Candidate research links are not evidence until actually read and checked.
   Never invent pricing, features, guarantees, performance, statistics,
   testimonials or personal experience. Remove unsupported claims and placeholders.
5. Add factual sources to frontmatter (rendered as an article source list):

   ```yaml
   sources:
     - url: "https://kinsta.com/docs/"
       title: "The specific official document actually consulted"
       checkedAt: "2026-10-15"
   ```

   Use the precise document URL, actual title and actual date of review, not the
   generic example above. Verify internal links and avoid keyword stuffing.
   Run `npm run content -- validate wordpress-migration-planning` to check that
   draft's body before human approval. This still excludes it from published routes.
   If no existing article is relevant, explain why in frontmatter `internalLinksNote`
   (at least ten characters) rather than adding an unrelated link.
6. **Human approval → Publish:** A human editor must explicitly add the following review record **only after**
   performing the checks, update `pubDate`/`updatedDate` as appropriate, and
   separately change `draft` to `false`:

   ```yaml
   review:
     approvedBy: "Actual editor name or GitHub handle"
     approvedAt: "2026-10-15"
     factsChecked: true
     originalContent: true
     noInventedExperience: true
     readerValueChecked: true
   ```

   Never ask the AI to approve itself. Re-review after substantive edits and
   periodically recheck published factual claims; dates do not prove freshness.
   Use repository review/branch protection to restrict who may approve changes.
   Metadata records human attestation, not cryptographic identity verification.

### Publication safeguards

`npm run build` validates frontmatter using the existing Astro/Zod content schema.
Publishing affiliate or AI-generated content requires a review record, keyword,
intent and dated HTTPS sources; Kinsta affiliate articles also require an official
Kinsta source. Future review/source dates and incomplete review flags fail the build.
These automated checks cannot establish truth, originality or whether a claim is
supported: a human must perform those checks. Unapproved drafts stay out of static
routes, related posts, listings, RSS and therefore the generated sitemap.
Preview a draft in your editor; there is intentionally no public draft-preview route.

For published affiliate/AI articles (and a draft explicitly selected for review),
quality checks report duplicate titles, placeholders, malformed HTTP(S) URLs,
broken root-relative blog/static-page/asset links, missing contextual internal
links, repeated headings, unclosed code fences, missing H2 structure and obvious
exact-phrase overuse. A 250-word floor excludes code blocks and is only a basic
substance check, never proof of quality. Markdown/MDX compilation happens in Astro.
Source-link reachability, factual support, fragment anchors, complex Markdown
syntax and editorial relevance still need human review; no unreliable external
network availability check is treated as proof of accuracy.
File-derived slugs must use letters, numbers, underscores and hyphens; duplicate
case-insensitive MD/MDX slugs (including nested `index` collisions) fail prebuild.
Do not override slugs in frontmatter. Existing `pubDate`, tags and SEO architecture
are retained rather than introducing parallel date/category/canonical fields.

Run `npx playwright test tests/content-policy.spec.ts` for policy/workflow checks
and `npm run validate:content` (the normal build plus content checks) before submitting through the normal
repository process. GitHub Pages still deploys only from `main` using the existing
workflow. A separate read-only pull-request workflow runs the safeguards and build;
it has no deployment or social publishing permissions. There are no scheduled AI publishing jobs.

The existing Mastodon publisher is now manual-only (`workflow_dispatch`) to
prevent pushing a generated draft from automatically sharing it. Do not invoke it
for drafts; independently verify that an approved article is live first.
No automated third-party outreach, spam, paid advertising, fake reviews or
testimonials are part of this system.

The existing `modern-wordpress` article remains available at its original URL.
Its embedded tracking link and unverified promotional offer were removed, and it
has no affiliate CTA. Before opting that article into `affiliate: "kinsta"`,
complete source/fact review and add the explicit approval record. Its existing
account of personal experience is preserved as source material, not independently
verified by this system.

### Existing-content audit and candidate backlog

The initial audit found 26 Markdown posts. `modern-wordpress` is the existing
hosting/Kinsta article and held the sole embedded Kinsta tracking URL. Update that
article instead of creating another generic managed-hosting explainer.
`wordpress-7` is a short update-policy thought, not a comprehensive hosting guide.
`lazy-loading` and `silence-in-the-library` are relevant performance/dependency
resources where the context fits; do not link travel, personal or PWA posts simply
to increase link count. Existing posts have no duplicate titles, but a shared-vs-managed
worksheet overlaps the existing hosting explainer: merge it unless research proves
distinct value. No new articles have been generated from the backlog.

The 20 ranked candidates are in `content/opportunities.json`. Commercial intent
scores use an editorial 1–5 scale (1: mostly educational; 5: active provider choice),
and competition labels are explicitly unverified estimates, not search-volume data:

1. Refresh the existing managed WordPress hosting explainer/checklist.
2. Migration planning and rollback.
3. Total hosting cost worksheet.
4. Agency hosting shortlists.
5. Small-business hosting decisions.
6. WooCommerce hosting requirements.
7. High-traffic capacity evaluation.
8. Freelancer client handover.
9. Managed-vs-shared workload decision (merge if overlapping).
10. Kinsta alternatives.
11. Kinsta vs WP Engine workflow comparison.
12. Managed hosting vs self-managed VPS responsibilities.
13. Performance diagnosis before switching hosts.
14. Staging and update workflow.
15. Backup recovery evaluation.
16. Hosting support scope.
17. Membership-site uncached workloads.
18. Multisite compatibility.
19. Hosting plan limits.
20. Portability and exit planning.

Research official sources and actual search intent before commissioning any of
these. Each candidate records audience, secondary topics, Kinsta relevance,
competition estimate, suggested CTA, internal-link candidates and its distinct
reason to exist. The backlog is not a publishing queue.
