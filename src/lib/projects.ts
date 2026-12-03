import { z } from 'astro/zod';
import projectsRaw from '../content/data/projects.json' with { type: 'json' };

const text = z.string().trim().min(1);
const projectSchema = z.object({
  id: z.number().int().positive(),
  title: text,
  description: text,
  image: text,
  category: text,
  createdAt: z.string().date(),
  featured: z.boolean(),
  technologies: z.array(text),
  liveUrl: z.string().url().optional(),
  repoUrl: z.string().url().optional(),
  casestudy: z.boolean().default(false),
  theProblem: text.optional(),
  theSolution: text.optional(),
  theChallenges: text.optional(),
  theResults: text.optional(),
}).superRefine((project, context) => {
  if (!project.casestudy) return;
  for (const field of ['theProblem', 'theSolution'] as const) {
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

export function getProjectSlug(project: Pick<Project, 'title'>): string {
  return project.title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
}

export const projectsSchema = z.array(projectSchema).superRefine((projects, context) => {
  const slugs = new Set<string>();
  projects.forEach((project, index) => {
    if (!project.casestudy) return;
    const slug = getProjectSlug(project);
    if (!slug || slugs.has(slug)) {
      context.addIssue({
        code: 'custom',
        path: [index, 'title'],
        message: 'Enabled case studies must have a non-empty, unique URL slug.',
      });
    }
    slugs.add(slug);
  });
});

export const projects = projectsSchema.parse(projectsRaw);
