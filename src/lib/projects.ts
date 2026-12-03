import { existsSync, statSync } from 'node:fs';
import { posix, resolve, sep } from 'node:path';
import { z } from 'astro/zod';
import projectsRaw from '../content/data/projects.json' with { type: 'json' };

const text = z.string().trim().min(1);
const publicDirectory = resolve('public');
const image = text.regex(/^\/(?!\/)[^?#%\\]+\.(avif|gif|jpe?g|png|webp)$/).refine((path) => {
  const file = resolve(publicDirectory, `.${path}`);
  return posix.normalize(path) === path && file.startsWith(`${publicDirectory}${sep}`)
    && existsSync(file) && statSync(file).isFile();
}, 'Images must reference an existing image file inside public/.');
const externalUrl = z.string().url().refine(
  (value) => /^https?:\/\//i.test(value),
  'External links must use HTTP or HTTPS.',
);
const projectSchema = z.object({
  id: z.number().int().positive(),
  title: text,
  description: text,
  image,
  imageAlt: text.optional(),
  category: text,
  createdAt: z.string().date(),
  featured: z.boolean(),
  technologies: z.array(text),
  liveUrl: externalUrl.optional(),
  repoUrl: externalUrl.optional(),
  casestudy: z.boolean().default(false),
  slug: text.regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/).optional(),
  role: text.optional(),
  collaboration: text.optional(),
  screenshots: z.array(z.object({
    image,
    alt: text,
    caption: text.optional(),
  })).optional(),
  theProblem: text.optional(),
  theSolution: text.optional(),
  theChallenges: text.optional(),
  theResults: text.optional(),
}).superRefine((project, context) => {
  if (!project.casestudy) return;
  for (const field of ['slug', 'theProblem', 'theSolution'] as const) {
    if (!project[field]) {
      context.addIssue({
        code: 'custom',
        path: [field],
        message: `Enabled case studies require ${field}.`,
      });
    }
  }
});

export type Project = z.infer<typeof projectSchema>;

export function getProjectSlug(project: Pick<Project, 'slug' | 'title'>): string {
  if (!project.slug) throw new Error(`Project "${project.title}" needs an explicit case-study slug.`);
  return project.slug;
}

export const projectsSchema = z.array(projectSchema).superRefine((projects, context) => {
  const ids = new Set<number>();
  const slugs = new Set<string>();
  projects.forEach((project, index) => {
    if (ids.has(project.id)) {
      context.addIssue({
        code: 'custom',
        path: [index, 'id'],
        message: 'Project IDs must be unique.',
      });
    }
    ids.add(project.id);
    if (!project.casestudy || !project.slug) return;
    if (slugs.has(project.slug)) {
      context.addIssue({
        code: 'custom',
        path: [index, 'slug'],
        message: 'Enabled case studies must have a unique URL slug.',
      });
    }
    slugs.add(project.slug);
  });
});

export const projects = projectsSchema.parse(projectsRaw);
