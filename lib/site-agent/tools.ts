import { tool } from "ai";
import { z } from "zod";
import { prisma } from "@/lib/prisma";

const ALLOWED_FINANCE_ROLES = ["STUDENT", "ADMIN", "SUPER_ADMIN", "FINANCE"];

function tokenizeQuery(raw: string): string[] {
  return raw
    .trim()
    .split(/\s+/)
    .map((t) => t.trim())
    .filter((t) => t.length >= 2);
}

function buildMultiWordFilter(
  raw: string,
  fields: readonly (
    | "firstName"
    | "middleName"
    | "lastName"
    | "fullName"
    | "userName"
    | "authorName"
    | "headline"
  )[]
) {
  const tokens = tokenizeQuery(raw);
  const terms = tokens.length > 0 ? tokens : [raw.trim()];

  const mapField = (field: (typeof fields)[number], token: string) => {
    switch (field) {
      case "firstName":
        return { firstName: { contains: token, mode: "insensitive" as const } };
      case "middleName":
        return { middleName: { contains: token, mode: "insensitive" as const } };
      case "lastName":
        return { lastName: { contains: token, mode: "insensitive" as const } };
      case "fullName":
        return { fullName: { contains: token, mode: "insensitive" as const } };
      case "userName":
        return {
          user: { name: { contains: token, mode: "insensitive" as const } },
        };
      case "authorName":
        return {
          author: { name: { contains: token, mode: "insensitive" as const } },
        };
      case "headline":
        return { headline: { contains: token, mode: "insensitive" as const } };
    }
  };

  return {
    AND: terms.map((token) => ({
      OR: fields.map((field) => mapField(field, token)),
    })),
  };
}

function tagVariants(query: string): string[] {
  const trimmed = query.trim();
  if (!trimmed) return [];
  const capitalized =
    trimmed.charAt(0).toUpperCase() + trimmed.slice(1).toLowerCase();
  return Array.from(
    new Set([trimmed, trimmed.toLowerCase(), trimmed.toUpperCase(), capitalized])
  );
}

function formatStudentName(s: {
  firstName: string;
  middleName: string | null;
  lastName: string;
}): string {
  return [s.lastName, s.middleName, s.firstName].filter(Boolean).join(" ");
}

export function createTools(session: { userId?: string; role?: string }) {
  return {
    searchStudent: tool({
      description:
        "Recherche un étudiant par nom (prénom, nom, post-nom) et retourne son nom complet, sa promotion, son département et son année académique.",
      inputSchema: z.object({
        name: z.string().min(2).describe("Nom, post-nom ou prénom de l'étudiant"),
      }),
      execute: async ({ name }) => {
        const students = await prisma.student.findMany({
          where: buildMultiWordFilter(name, [
            "lastName",
            "middleName",
            "firstName",
          ]),
          select: {
            firstName: true,
            middleName: true,
            lastName: true,
            promotion: { select: { name: true, academicYear: true } },
            department: { select: { name: true } },
          },
          orderBy: [{ lastName: "asc" }, { firstName: "asc" }],
          take: 10,
        });

        return students.map((s) => ({
          fullName: formatStudentName(s),
          firstName: s.firstName,
          middleName: s.middleName,
          lastName: s.lastName,
          promotion: s.promotion.name,
          academicYear: s.promotion.academicYear,
          department: s.department.name,
        }));
      },
    }),

    checkContributionDebt: tool({
      description:
        "Vérifie les contributions en attente ou partielles d'un étudiant. Accessible uniquement aux utilisateurs connectés avec rôle étudiant, admin, super_admin ou finance.",
      inputSchema: z.object({
        name: z.string().min(2).describe("Nom, post-nom ou prénom de l'étudiant"),
      }),
      execute: async ({ name }) => {
        if (
          !session.userId ||
          !ALLOWED_FINANCE_ROLES.includes(session.role ?? "")
        ) {
          return {
            restricted: true,
            message:
              "La consultation des contributions est réservée aux étudiants connectés. Veuillez vous connecter avec un compte étudiant puis réessayer.",
          };
        }

        const students = await prisma.student.findMany({
          where: buildMultiWordFilter(name, [
            "lastName",
            "middleName",
            "firstName",
          ]),
          select: {
            firstName: true,
            middleName: true,
            lastName: true,
            promotion: { select: { name: true, academicYear: true } },
            department: { select: { name: true } },
            contributions: {
              where: { status: { in: ["PENDING", "PARTIAL"] } },
              select: {
                status: true,
                amount: true,
                paidAmount: true,
                carriedDebt: true,
                contribution: {
                  select: {
                    label: true,
                    frequency: true,
                    month: {
                      select: {
                        label: true,
                        month: true,
                        year: true,
                        academicYear: { select: { label: true } },
                      },
                    },
                  },
                },
              },
              orderBy: { createdAt: "desc" },
              take: 10,
            },
          },
          take: 5,
        });

        return students.map((s) => ({
          fullName: formatStudentName(s),
          promotion: s.promotion.name,
          academicYear: s.promotion.academicYear,
          department: s.department.name,
          pending: s.contributions.map((c) => ({
            academicYear:
              c.contribution.month.academicYear?.label ??
              s.promotion.academicYear,
            month: c.contribution.month.label,
            label: c.contribution.label,
            frequency: c.contribution.frequency,
            status: c.status,
            amount: Number(c.amount),
            paidAmount: Number(c.paidAmount),
            carriedDebt: Number(c.carriedDebt),
            remaining: Math.max(0, Number(c.amount) - Number(c.paidAmount)),
          })),
        }));
      },
    }),

    searchProject: tool({
      description:
        "Recherche un projet étudiant publié par titre, résumé ou tag. Retourne le titre, l'auteur (nom uniquement) et le lien.",
      inputSchema: z.object({
        query: z.string().min(2).describe("Titre, tag ou mot-clé du projet"),
      }),
      execute: async ({ query }) => {
        const tokens = tokenizeQuery(query);
        const terms = tokens.length > 0 ? tokens : [query.trim()];
        const variants = Array.from(
          new Set([query, ...terms].flatMap((t) => tagVariants(t)))
        );

        const projects = await prisma.project.findMany({
          where: {
            status: "PUBLISHED",
            OR: [
              {
                AND: terms.map((token) => ({
                  OR: [
                    { title: { contains: token, mode: "insensitive" } },
                    { excerpt: { contains: token, mode: "insensitive" } },
                  ],
                })),
              },
              ...(variants.length > 0 ? [{ tags: { hasSome: variants } }] : []),
            ],
          },
          select: {
            title: true,
            slug: true,
            excerpt: true,
            department: true,
            projectType: true,
            tags: true,
            author: { select: { name: true } },
          },
          orderBy: { publishedAt: "desc" },
          take: 5,
        });

        return projects.map((p) => ({
          title: p.title,
          slug: p.slug,
          excerpt: p.excerpt,
          department: p.department,
          projectType: p.projectType,
          tags: p.tags,
          authorName: p.author.name,
          url: `/innovation/${p.slug}`,
        }));
      },
    }),

    searchProjectsByAuthor: tool({
      description:
        "Liste les projets publiés par un auteur donné (nom). Utile pour répondre à « quels sont les projets de X ».",
      inputSchema: z.object({
        authorName: z.string().min(2).describe("Nom de l'auteur"),
      }),
      execute: async ({ authorName }) => {
        const projects = await prisma.project.findMany({
          where: {
            status: "PUBLISHED",
            ...buildMultiWordFilter(authorName, ["authorName"]),
          },
          select: {
            title: true,
            slug: true,
            excerpt: true,
            department: true,
            projectType: true,
            author: { select: { name: true } },
          },
          take: 10,
          orderBy: { publishedAt: "desc" },
        });

        return projects.map((p) => ({
          title: p.title,
          slug: p.slug,
          excerpt: p.excerpt,
          department: p.department,
          projectType: p.projectType,
          authorName: p.author.name,
          url: `/innovation/${p.slug}`,
        }));
      },
    }),

    searchArticle: tool({
      description:
        "Recherche un article du blog publié par titre, extrait ou contenu, et retourne son contenu pour répondre aux questions détaillées.",
      inputSchema: z.object({
        query: z.string().min(2).describe("Titre, mot-clé ou sujet de l'article"),
      }),
      execute: async ({ query }) => {
        const tokens = tokenizeQuery(query);
        const terms = tokens.length > 0 ? tokens : [query.trim()];

        const buildCondition = (token: string) => ({
          OR: [
            { title: { contains: token, mode: "insensitive" as const } },
            { excerpt: { contains: token, mode: "insensitive" as const } },
            { content: { contains: token, mode: "insensitive" as const } },
          ],
        });

        // 1. Recherche stricte (tous les mots-clés présents)
        let articles = await prisma.article.findMany({
          where: {
            status: "PUBLISHED",
            AND: terms.map(buildCondition),
          },
          select: {
            title: true,
            slug: true,
            excerpt: true,
            content: true,
            publishedAt: true,
            category: { select: { name: true } },
            author: { select: { name: true } },
          },
          take: 5,
          orderBy: { publishedAt: "desc" },
        });

        // 2. Fallback souple (au moins un mot-clé présent) si aucun résultat strict
        if (articles.length === 0 && terms.length > 1) {
          articles = await prisma.article.findMany({
            where: {
              status: "PUBLISHED",
              OR: terms.map(buildCondition),
            },
            select: {
              title: true,
              slug: true,
              excerpt: true,
              content: true,
              publishedAt: true,
              category: { select: { name: true } },
              author: { select: { name: true } },
            },
            take: 5,
            orderBy: { publishedAt: "desc" },
          });
        }

        return articles.map((a) => ({
          title: a.title,
          slug: a.slug,
          excerpt: a.excerpt,
          content: a.content.slice(0, 4000),
          publishedAt: a.publishedAt,
          category: a.category?.name ?? null,
          authorName: a.author.name,
          url: `/articles/${a.slug}`,
        }));
      },
    }),

    searchPortfolio: tool({
      description:
        "Recherche un portfolio étudiant public par nom, accroche ou compétence. Retourne le nom, l'accroche et le lien public.",
      inputSchema: z.object({
        query: z.string().min(2).describe("Nom, compétence ou accroche"),
      }),
      execute: async ({ query }) => {
        const variants = tagVariants(query);
        const portfolios = await prisma.portfolio.findMany({
          where: {
            isPublic: true,
            OR: [
              buildMultiWordFilter(query, ["userName", "headline"]),
              ...(variants.length > 0
                ? [{ skills: { hasSome: variants } }]
                : []),
            ],
          },
          select: {
            slug: true,
            headline: true,
            skills: true,
            averageRating: true,
            ratingCount: true,
            user: { select: { name: true } },
          },
          take: 5,
          orderBy: [{ averageRating: "desc" }, { ratingCount: "desc" }],
        });

        return portfolios.map((p) => ({
          fullName: p.user.name,
          headline: p.headline,
          skills: p.skills,
          averageRating: Number(p.averageRating.toFixed(1)),
          ratingCount: p.ratingCount,
          url: `/portfolio/${p.slug}`,
        }));
      },
    }),

    searchCommitteeMember: tool({
      description:
        "Recherche un membre du comité par nom. Retourne son nom, son rôle, son ministère, sa bio, l'année du mandat et le lien vers sa fiche.",
      inputSchema: z.object({
        name: z.string().min(2).describe("Nom du membre du comité"),
      }),
      execute: async ({ name }) => {
        const members = await prisma.committeeMember.findMany({
          where: buildMultiWordFilter(name, ["fullName"]),
          select: {
            id: true,
            fullName: true,
            role: true,
            roleLabel: true,
            bio: true,
            committee: { select: { name: true, year: true, status: true } },
            ministry: { select: { name: true } },
          },
          orderBy: { displayOrder: "asc" },
          take: 5,
        });

        return members.map((m) => ({
          fullName: m.fullName,
          role: m.roleLabel ?? m.role,
          bio: m.bio,
          ministry: m.ministry?.name ?? null,
          committeeName: m.committee.name,
          committeeYear: m.committee.year,
          committeeStatus: m.committee.status,
          url: `/comite/${m.id}`,
        }));
      },
    }),
  };
}