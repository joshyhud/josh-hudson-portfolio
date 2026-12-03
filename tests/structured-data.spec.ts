import { test, expect } from '@playwright/test';
import { preview } from 'astro';
import sharp from 'sharp';
import { execFileSync } from 'node:child_process';
import { copyFile, mkdtemp, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { getProjectSlug, projects } from '../src/lib/projects';

test.describe.configure({ mode: 'serial' });

let directory: string | undefined;
let output: string;
let server: Awaited<ReturnType<typeof preview>> | undefined;
let baseURL: string;

test.beforeAll(async () => {
  test.setTimeout(120_000);
  directory = await mkdtemp(join(tmpdir(), 'structured-data-'));
  output = join(directory, 'dist');
  const fixture = join(directory, 'article.astro');
  const caseStudyFixture = join(directory, 'case-study.astro');
  const layout = fileURLToPath(new URL('../src/layouts/BlogPost.astro', import.meta.url));
  const caseStudy = fileURLToPath(new URL('../src/pages/work/[...slug].astro', import.meta.url));
  const projectModule = fileURLToPath(new URL('../src/lib/projects.ts', import.meta.url));
  await copyFile(new URL('../public/img/frontlineaids.webp', import.meta.url), join(directory, 'hero.webp'));
  await writeFile(fixture, `---
import BlogPost from ${JSON.stringify(layout)};
import heroImage from './hero.webp';
---
<BlogPost
  title="Article metadata fixture"
  description="An article with a distinct hero image and a recorded update."
  pubDate={new Date('2026-01-01T10:00:00Z')}
  updatedDate={new Date('2026-01-02T10:00:00Z')}
  heroImage={heroImage}
  relatedPosts={[]}
>
  <p>Article body for the metadata regression test.</p>
</BlogPost>
`);
  await writeFile(caseStudyFixture, `---
import CaseStudy from ${JSON.stringify(caseStudy)};
import { projects } from ${JSON.stringify(projectModule)};
const project = projects.find(project => project.casestudy);
if (!project) throw new Error('The case-study fixture needs an enabled project.');
---
<CaseStudy project={{
  ...project,
  role: 'Fixture development role',
  collaboration: 'Fixture design team',
  theChallenges: undefined,
  theResults: undefined,
  screenshots: [
    { image: '/img/frontlineaids.webp', alt: 'Fixture CMS screenshot', caption: 'Fixture gallery caption' },
    { image: project.image, alt: 'Fixture second screenshot' },
  ],
}} />
`);
  const config = {
    outDir: output,
    cacheDir: join(directory, 'astro-cache'),
    vite: { cacheDir: join(directory, 'vite-cache') },
  };
  execFileSync(process.execPath, [
    '--input-type=module',
    '-e',
    `import { build } from 'astro';
     const config = ${JSON.stringify(config)};
     config.integrations = [{
       name: 'metadata-test-fixture',
       hooks: {
         'astro:config:setup': ({ injectRoute }) => {
           injectRoute({
             pattern: '/__metadata-fixture',
             entrypoint: ${JSON.stringify(fixture)},
           });
           injectRoute({
             pattern: '/__case-study-fixture',
             entrypoint: ${JSON.stringify(caseStudyFixture)},
           });
         },
       },
     }];
     await build(config);
     process.exit(0);`,
  ], { timeout: 120_000, stdio: 'pipe' });
  server = await preview({
    ...config,
    logLevel: 'silent',
    server: { host: '127.0.0.1', port: 0 },
  });
  baseURL = `http://127.0.0.1:${server.port}`;
});

test.afterAll(async () => {
  if (server) await server.stop();
  if (directory) await rm(directory, { recursive: true, force: true });
});

async function readSchema(path: string) {
  const html = await readFile(join(output, path), 'utf8');
  const scripts = [...html.matchAll(/<script\b[^>]*type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/g)];
  expect(scripts, path).toHaveLength(1);
  const head = html.slice(html.indexOf('<head'), html.indexOf('</head>'));
  expect(head, path).toContain(scripts[0][0]);
  const schema: Record<string, unknown> = JSON.parse(scripts[0][1]);
  return { schema, html };
}

function readMetadata(html: string): Record<string, string> {
  return Object.fromEntries(
    [...html.matchAll(/<meta (?:name|property)="([^"]+)" content="([^"]*)"[^>]*>/g)]
      .map(match => [match[1], match[2]]),
  );
}

test('blog index has distinct metadata and regular pages use the website type', async () => {
  const homepage = await readFile(join(output, 'index.html'), 'utf8');
  const blog = await readFile(join(output, 'blog/index.html'), 'utf8');
  const homeMetadata = readMetadata(homepage);
  const blogMetadata = readMetadata(blog);
  expect(blog.match(/<title>([^<]+)<\/title>/)?.[1]).toContain('Blog');
  expect(blogMetadata['og:title']).not.toBe(homeMetadata['og:title']);
  expect(blogMetadata.description).not.toBe(homeMetadata.description);

  for (const path of ['index.html', 'about/index.html', 'work/index.html', 'blog/index.html']) {
    const metadata = readMetadata(await readFile(join(output, path), 'utf8'));
    expect(metadata['og:type'], path).toBe('website');
    expect(metadata['og:image'], path).toMatch(/^https:\/\/josh-hudson\.co\.uk\//);
    expect(metadata['twitter:image'], path).toBe(metadata['og:image']);
  }
});

test('homepage and about page share one accurately named Person and real profiles', async () => {
  const home = await readSchema('index.html');
  const about = await readSchema('about/index.html');
  expect(home.schema).toMatchObject({
    '@type': 'Person',
    '@id': 'https://josh-hudson.co.uk/#person',
    name: 'Josh Hudson',
    url: 'https://josh-hudson.co.uk/',
  });
  expect(about.schema).toEqual(home.schema);
  expect(home.schema.sameAs).toEqual(expect.arrayContaining([
    'https://github.com/joshyhud',
  ]));
  expect(JSON.stringify(home.schema)).not.toContain('yourusername');
  expect(home.schema).not.toHaveProperty('worksFor');
  const profiles = home.schema.sameAs;
  if (!Array.isArray(profiles)) throw new Error('Person.sameAs must be an array');
  for (const profile of profiles) {
    expect(home.html).toContain(`href="${profile}"`);
  }
});

test('work is a collection page, not a person named after the page title', async () => {
  const { schema } = await readSchema('work/index.html');
  const { schema: { '@context': context, ...person } } = await readSchema('index.html');
  expect(schema).toMatchObject({
    '@context': context,
    '@type': 'CollectionPage',
    url: expect.stringMatching(/^https:\/\/josh-hudson\.co\.uk\/work\/?$/),
    name: expect.stringContaining('Portfolio'),
    about: person,
  });
});

test('every article has one linked BlogPosting with a typed author and complete dates', async () => {
  const home = await readSchema('index.html');
  const { '@context': context, ...person } = home.schema;
  const fallbackImage = readMetadata(home.html)['og:image'];
  const entries = await readdir(join(output, 'blog'), { withFileTypes: true });
  const articles = entries.filter(entry => entry.isDirectory());
  expect(articles.length).toBeGreaterThan(0);
  for (const article of articles) {
    const { schema, html } = await readSchema(`blog/${article.name}/index.html`);
    const canonical = html.match(/<link rel="canonical" href="([^"]+)"/)?.[1];
    expect(canonical).toBeTruthy();
    expect(schema).toMatchObject({
      '@context': context,
      '@type': 'BlogPosting',
      '@id': `${canonical}#article`,
      url: canonical,
      mainEntityOfPage: { '@type': 'WebPage', '@id': canonical },
      author: person,
      publisher: { '@id': person['@id'] },
      datePublished: expect.any(String),
      dateModified: expect.any(String),
    });
    expect(Number.isFinite(Date.parse(String(schema.datePublished)))).toBe(true);
    expect(Number.isFinite(Date.parse(String(schema.dateModified)))).toBe(true);
    expect(schema.publisher).not.toHaveProperty('logo');
    const metadata = readMetadata(html);
    expect(metadata['og:type']).toBe('article');
    expect(metadata['og:image']).toBe(schema.image ?? fallbackImage);
    expect(metadata['twitter:image']).toBe(metadata['og:image']);
    expect([...html.matchAll(/<h1\b/g)], article.name).toHaveLength(1);
    expect(html.indexOf('<h1'), article.name).toBeLessThan(html.indexOf('class="prose container"'));
    expect(html.indexOf('class="prose container"'), article.name).toBeLessThan(html.indexOf('class="related-posts"'));
  }
  const { schema } = await readSchema('blog/modern-wordpress/index.html');
  expect(schema.datePublished).toBe('2026-04-15T12:00:00.000Z');
  expect(schema.dateModified).toBe(schema.datePublished);
});

test('article hero image reaches both social previews and preserves its recorded update', async () => {
  const { schema, html } = await readSchema('__metadata-fixture/index.html');
  const metadata = readMetadata(html);
  const homepage = readMetadata(await readFile(join(output, 'index.html'), 'utf8'));
  expect(metadata['og:type']).toBe('article');
  expect(metadata['og:image']).toMatch(/^https:\/\/josh-hudson\.co\.uk\//);
  expect(metadata['og:image']).toBe(schema.image);
  expect(metadata['og:image']).not.toBe(homepage['og:image']);
  expect(metadata['twitter:image']).toBe(schema.image);
  expect(schema.dateModified).toBe('2026-01-02T10:00:00.000Z');
});

test('only enabled case studies get pages, project links, and sitemap entries', async () => {
  const enabled = projects.filter(project => project.casestudy);
  const directories = (await readdir(join(output, 'work'), { withFileTypes: true }))
    .filter(entry => entry.isDirectory()).map(entry => entry.name).sort();
  expect(directories).toEqual(enabled.map(getProjectSlug).sort());

  const work = await readFile(join(output, 'work/index.html'), 'utf8');
  const sitemap = await readFile(join(output, 'sitemap-0.xml'), 'utf8');
  for (const project of enabled) {
    const url = `/work/${getProjectSlug(project)}/`;
    expect(work).toContain(`href="${url}"`);
    expect(sitemap).toContain(`https://josh-hudson.co.uk${url}`);
  }
  const sitemapStudies = [...sitemap.matchAll(/<loc>https:\/\/josh-hudson\.co\.uk\/work\/([^<]+)<\/loc>/g)]
    .map(match => match[1].replace(/\/$/, '')).sort();
  expect(sitemapStudies).toEqual(enabled.map(getProjectSlug).sort());
});

test('project buttons prefer case studies and otherwise open the live site on both grids', async ({ page }) => {
  await page.route('**/*', route => route.abort());
  for (const path of ['work/index.html', 'index.html']) {
    await page.setContent(await readFile(join(output, path), 'utf8'));
    for (const card of await page.locator('.project-card').all()) {
      const title = await card.locator('.project-title').textContent();
      const project = projects.find(project => project.title === title);
      if (!project) throw new Error(`Unknown rendered project: ${title}`);
      const button = card.locator('.project-links .btn-primary');
      if (project.casestudy) {
        await expect(button).toHaveText('View case study');
        await expect(button).toHaveAttribute('href', `/work/${getProjectSlug(project)}/`);
        await expect(button).not.toHaveAttribute('target', '_blank');
      } else if (project.liveUrl) {
        await expect(button).toHaveText('Live Site');
        await expect(button).toHaveAttribute('href', project.liveUrl);
        await expect(button).toHaveAttribute('target', '_blank');
      } else {
        await expect(button).toHaveCount(0);
      }
      await expect(card.locator('a[href^="/work/"]')).toHaveCount(project.casestudy ? 1 : 0);
    }
  }
});

test('case-study template uses the project copy, image, and page-specific metadata', async ({ page }) => {
  await page.route('**/*', route => route.abort());
  for (const project of projects.filter(project => project.casestudy)) {
    const { schema, html } = await readSchema(`work/${getProjectSlug(project)}/index.html`);
    const metadata = readMetadata(html);
    expect(schema).toMatchObject({
      '@type': 'CreativeWork',
      description: project.description,
      image: `https://josh-hudson.co.uk${project.image}`,
      author: { '@type': 'Person', name: 'Josh Hudson' },
    });
    expect(metadata['og:image']).toBe(schema.image);
    expect(metadata['twitter:image']).toBe(schema.image);
    expect([...html.matchAll(/<h1\b/g)]).toHaveLength(1);
    await page.setContent(html);
    await expect(page.locator('article h1')).toHaveText(project.title);
    const hero = page.locator('.case-study__image img').first();
    await expect(hero).toHaveAttribute('alt', project.imageAlt ?? `${project.title} website`);
    await expect(hero).toHaveAttribute('loading', 'eager');
    await expect(hero).toHaveAttribute('fetchpriority', 'high');
    const src = await hero.getAttribute('src');
    if (!src) throw new Error('Case-study hero must have a source.');
    expect(src).not.toBe(project.image);
    const dimensions = await sharp(await readFile(join(output, src))).metadata();
    await expect(hero).toHaveAttribute('width', String(dimensions.width));
    await expect(hero).toHaveAttribute('height', String(dimensions.height));
    const variants = (await hero.getAttribute('srcset'))?.split(',') ?? [];
    expect(variants.length).toBeGreaterThan(1);
    for (const variant of variants) {
      const [path, descriptor] = variant.trim().split(/\s+/);
      const resized = await sharp(await readFile(join(output, path))).metadata();
      expect(descriptor).toBe(`${resized.width}w`);
      expect(resized.format).toBe('webp');
    }
    await expect(page.getByRole('link', { name: "Let's talk about your project" }))
      .toHaveAttribute('href', 'mailto:hello@josh-hudson.co.uk');
    if (project.role) await expect(page.locator('.case-study__details')).toContainText(project.role);
    if (!project.collaboration) await expect(page.getByText('Collaboration and credits', { exact: true })).toHaveCount(0);
    await expect(page.locator('#case-study-screenshots')).toHaveCount(project.screenshots?.length ? 1 : 0);
    for (const [section, content] of [
      ['problem', project.theProblem],
      ['solution', project.theSolution],
      ['challenges', project.theChallenges],
      ['results', project.theResults],
    ]) {
      const element = page.locator(`section[aria-labelledby="case-study-${section}"]`);
      if (content) await expect(element.locator('p')).toHaveText(content.split(/\n\s*\n/));
      else await expect(element).toHaveCount(0);
    }
  }
});

test('optional credits and screenshot captions render while absent text sections are omitted', async ({ page }) => {
  await page.route('**/*', route => route.abort());
  await page.setContent(await readFile(join(output, '__case-study-fixture/index.html'), 'utf8'));
  await expect(page.locator('.case-study__details')).toContainText('Fixture development role');
  await expect(page.locator('.case-study__details')).toContainText('Fixture design team');
  await expect(page.locator('#case-study-challenges, #case-study-results')).toHaveCount(0);
  const gallery = page.locator('section[aria-labelledby="case-study-screenshots"]');
  await expect(gallery.locator('img')).toHaveCount(2);
  await expect(gallery.getByAltText('Fixture CMS screenshot')).toHaveAttribute('loading', 'lazy');
  await expect(gallery.getByAltText('Fixture second screenshot')).toHaveAttribute('srcset', /400w/);
  await expect(gallery.locator('figcaption')).toHaveCount(1);
  await expect(gallery.locator('figcaption')).toHaveText('Fixture gallery caption');
});

test('styled project actions are revealed by keyboard focus and navigate to the case study', async ({ page }) => {
  await page.route(url => url.origin !== baseURL, route => route.abort());
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto(`${baseURL}/work/`);
  const card = page.locator('.project-card').first();
  const button = card.getByRole('link', { name: 'View case study' });
  await page.mouse.move(0, 0);
  await expect(card.locator('.project-overlay')).toHaveCSS('opacity', '0');
  await page.locator('#category-filter').focus();
  await page.keyboard.press('Tab');
  await expect(button).toBeFocused();
  await expect(card.locator('.project-overlay')).toHaveCSS('opacity', '1');
  const href = await button.getAttribute('href');
  if (!href) throw new Error('The case-study button must have a URL.');
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL(`${baseURL}${href}`);
  await expect(page.locator('article h1')).toBeVisible();
});

test('touch project actions stay visible and case studies load responsive images without overflow', async ({ browser }) => {
  const context = await browser.newContext({
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
    deviceScaleFactor: 1,
  });
  try {
    await context.route(url => url.origin !== baseURL, route => route.abort());
    const page = await context.newPage();
    await page.goto(`${baseURL}/work/`);
    const card = page.locator('.project-card').first();
    await expect(card.locator('.project-overlay')).toHaveCSS('opacity', '1');
    await card.getByRole('link', { name: 'View case study' }).tap();
    await expect(page.locator('article h1')).toBeVisible();
    const hero = page.locator('.case-study__image img').first();
    await expect(hero).toHaveJSProperty('complete', true);
    const currentSrc = await hero.evaluate((image: HTMLImageElement) => image.currentSrc);
    const response = await page.request.get(currentSrc);
    expect(response.ok()).toBe(true);
    const dimensions = await sharp(await response.body()).metadata();
    expect(dimensions.width).toBeGreaterThan(0);
    expect(dimensions.width).toBeLessThanOrEqual(800);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
  } finally {
    await context.close();
  }
});
