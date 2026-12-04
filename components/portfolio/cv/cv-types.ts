export type CvExperience = {
  id: string;
  role: string;
  company: string;
  startDate: string;
  endDate?: string;
  location?: string;
  bullets: string[];
};

export type CvEducation = {
  id: string;
  degree: string;
  school: string;
  year: string;
  mention?: string;
};

export type CvProjectRef = {
  id: string;
  title: string;
  description?: string;
  url?: string;
  projectId?: string;
};

export type CvCertification = {
  id: string;
  name: string;
  issuer: string;
  year: string;
};

export type CvData = {
  basics: {
    fullName: string;
    headline?: string;
    email?: string;
    phone?: string;
    location?: string;
    photoUrl?: string;
    summary?: string;
    website?: string;
  };
  experiences: CvExperience[];
  education: CvEducation[];
  skills: {
    languages?: string[];
    frameworks?: string[];
    tools?: string[];
    spoken?: Array<{ lang: string; level: string }>;
  };
  projects: CvProjectRef[];
  certifications?: CvCertification[];
};

export const emptyCv: CvData = {
  basics: { fullName: "" },
  experiences: [],
  education: [],
  skills: {},
  projects: [],
  certifications: [],
};