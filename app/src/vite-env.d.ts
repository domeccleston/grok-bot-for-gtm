/// <reference types="vite/client" />

declare module "virtual:gtm-skills" {
  export interface TeamSkillDoc {
    slug: string;
    name: string;
    title: string;
    description: string;
    owner: string | null;
    systems: string[];
    filePath: string;
    raw: string;
    body: string;
  }

  export interface ContextDoc {
    slug: string;
    title: string;
    filePath: string;
    raw: string;
    body: string;
  }

  const data: {
    skills: TeamSkillDoc[];
    contextDocs: ContextDoc[];
  };
  export default data;
}
