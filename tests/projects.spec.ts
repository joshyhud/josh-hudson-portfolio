import { test, expect } from '@playwright/test';
import { getProjectSlug, projects, projectsSchema } from '../src/lib/projects';

const project = {
  ...projects[0],
  theProblem: undefined,
  theSolution: undefined,
  theChallenges: undefined,
  theResults: undefined,
};

test('disabled and legacy projects need no case-study content', () => {
  const { casestudy, ...legacy } = project;
  expect(projectsSchema.parse([legacy])[0].casestudy).toBe(false);
  expect(projectsSchema.safeParse([{ ...project, casestudy: false }]).success).toBe(true);
});

test('enabled case studies require problem and solution but allow optional sections to be omitted', () => {
  const enabled = { ...project, casestudy: true, slug: 'example-project' };
  expect(projectsSchema.safeParse([enabled]).success).toBe(false);
  expect(projectsSchema.safeParse([{ ...enabled, theProblem: 'A problem.' }]).success).toBe(false);
  expect(projectsSchema.safeParse([{
    ...enabled,
    theProblem: 'A problem.',
    theSolution: 'My contribution.',
  }]).success).toBe(true);
});

test('published slugs are explicit, valid, unique, and unaffected by title changes', () => {
  const enabled = {
    ...project,
    casestudy: true,
    slug: 'example-project',
    theProblem: 'A problem.',
    theSolution: 'My contribution.',
  };
  for (const slug of [undefined, '', 'UPPER-case', '../example', 'two--hyphens']) {
    expect(projectsSchema.safeParse([{ ...enabled, slug }]).success, String(slug)).toBe(false);
  }
  const renamed = projectsSchema.parse([{ ...enabled, title: 'A completely different title' }])[0];
  expect(getProjectSlug(renamed)).toBe('example-project');
  expect(projectsSchema.safeParse([
    enabled,
    { ...enabled, id: project.id + 1, title: 'A different project' },
  ]).success).toBe(false);
  expect(projectsSchema.safeParse([
    enabled,
    { ...enabled, id: project.id + 1, slug: 'another-project' },
  ]).success).toBe(true);
});

test('all projects require unique IDs, including unpublished projects', () => {
  expect(projectsSchema.safeParse([
    project,
    { ...project, title: 'Another project' },
  ]).success).toBe(false);
});

test('external links accept HTTP(S) only and report malformed URLs without throwing', () => {
  for (const field of ['liveUrl', 'repoUrl']) {
    for (const value of ['javascript:alert(1)', 'ftp://example.com', 'data:text/html,test', '/relative', 'not a URL']) {
      expect(projectsSchema.safeParse([{ ...project, [field]: value }]).success, `${field}: ${value}`).toBe(false);
    }
    for (const value of ['http://example.com', 'https://example.com/project']) {
      expect(projectsSchema.safeParse([{ ...project, [field]: value }]).success).toBe(true);
    }
  }
});

test('project and screenshot images must exist at canonical local public paths', () => {
  for (const image of ['/img/missing-case-study.webp', 'https://example.com/image.webp', '/../public/img/essenta.webp', '/img/../img/essenta.webp']) {
    expect(projectsSchema.safeParse([{ ...project, image }]).success, image).toBe(false);
    expect(projectsSchema.safeParse([{
      ...project,
      screenshots: [{ image, alt: 'An editor screenshot.' }],
    }]).success, image).toBe(false);
  }
  expect(projectsSchema.safeParse([{
    ...project,
    screenshots: [{ image: project.image, alt: 'An editor screenshot.', caption: 'Reusable content modules.' }],
  }]).success).toBe(true);
  expect(projectsSchema.safeParse([{
    ...project,
    screenshots: [{ image: project.image, alt: ' ' }],
  }]).success).toBe(false);
});
