import { test, expect } from '@playwright/test';
import { projects, projectsSchema } from '../src/lib/projects';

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
  const enabled = { ...project, casestudy: true };
  expect(projectsSchema.safeParse([enabled]).success).toBe(false);
  expect(projectsSchema.safeParse([{ ...enabled, theProblem: 'A problem.' }]).success).toBe(false);
  expect(projectsSchema.safeParse([{
    ...enabled,
    theProblem: 'A problem.',
    theSolution: 'My contribution.',
  }]).success).toBe(true);
});

test('enabled case studies cannot generate empty or conflicting URLs', () => {
  const enabled = {
    ...project,
    casestudy: true,
    theProblem: 'A problem.',
    theSolution: 'My contribution.',
  };
  expect(projectsSchema.safeParse([{ ...enabled, title: '---' }]).success).toBe(false);
  expect(projectsSchema.safeParse([
    { ...enabled, title: 'Example Project!' },
    { ...enabled, title: 'Example Project' },
  ]).success).toBe(false);
});
