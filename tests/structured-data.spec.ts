import { test, expect } from '@playwright/test';
import { execFileSync } from 'node:child_process';
import { mkdtemp, readFile, readdir, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

test.describe.configure({ mode: 'serial' });

let directory: string | undefined;
let output: string;

test.beforeAll(async () => {
  test.setTimeout(120_000);
  directory = await mkdtemp(join(tmpdir(), 'structured-data-'));
  output = join(directory, 'dist');
  const config = {
    outDir: output,
    cacheDir: join(directory, 'astro-cache'),
    vite: { cacheDir: join(directory, 'vite-cache') },
  };
  execFileSync(process.execPath, [
    '--input-type=module',
    '-e',
    `import { build } from 'astro'; await build(${JSON.stringify(config)}); process.exit(0);`,
  ], { timeout: 120_000, stdio: 'pipe' });
});

test.afterAll(async () => {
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
  const { schema: { '@context': context, ...person } } = await readSchema('index.html');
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
  }
  const { schema } = await readSchema('blog/modern-wordpress/index.html');
  expect(schema.datePublished).toBe('2026-04-15T12:00:00.000Z');
  expect(schema.dateModified).toBe(schema.datePublished);
});
