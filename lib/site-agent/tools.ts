import { tool } from "ai";
import { z } from "zod";
import { prisma } from "@/lib/prisma";

const ALLOWED_FINANCE_ROLES = ["STUDENT", "ADMIN", "SUPER_ADMIN", "FINANCE"];

export function createTools(session: {
  userId?: string;
  role?: string;
}) {
  return {
    searchStudent: tool({
      description:
        "Recherche un étudiant par nom (prénom, nom, post-nom) et retourne sa promotion et son département.",
      parameters: z.object({
        name: z.string().min(2).describe("Nom ou partie du nom de l'étudiant"),
      }),
      execute: async ({ name }) => {
        const students = await prisma.student.findMany({
          where: {
            OR: [
              { firstName: { contains: name, mode: "insensitive" } },
              { lastName: { contains: name, mode: "insensitive" } },
              { middleName: { contains: name, mode: "insensitive" } },
            ],
          },
          select: {
            firstName: true,
            middleName: true,
            lastName: true,
            promotion: { select: { name: true } },
            department: { select: { name: true } },
          },
          take: 10,
        });

        return students.map((s) => ({
          fullName: [s.firstName, s.middleName, s.lastName]
            .filter(Boolean)
            .join(" "),
          promotion: s.promotion.name,
          department: s.department.name,
        }));
      },
    }),

    checkContributionDebt: tool({
      description:
        "Vérifie les contributions en attente ou partielles d'un étudiant. Accessible uniquement aux utilisateurs connectés avec rôle étudiant, admin ou finance.",
      parameters: z.object({
        name: z.string().min(2).describe("Nom ou partie du nom"),
      }),
      execute: async ({ name }) => {
        // 🔒 Sécurité : rôle vérifié avant toute requête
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
          where: {
            OR: [
              { firstName: { contains: name, mode: "insensitive" } },
              { lastName: { contains: name, mode: "insensitive" } },
              { middleName: { contains: name, mode: "insensitive" } },
            ],
          },
          select: {
            firstName: true,
            middleName: true,
            lastName: true,
            promotion: { select: { name: true } },
            department: { select: { name: true } },
            contributions: {
              where: { status: { in: ["PENDING", "PARTIAL"] } },
              select: {
                status: true,
                amount: true,
                paidAmount: true,
                contribution: {
                  select: {
                    label: true,
                    month: { select: { label: true, month: true, year: true } },
                  },
                },
              },
              take: 6,
            },
          },
          take: 5,
        });

        return students.map((s) => ({
          fullName: [s.firstName, s.middleName, s.lastName]
            .filter(Boolean)
            .join(" "),
          promotion: s.promotion.name,
          department: s.department.name,
          pending: s.contributions.map((c) => ({
            month: c.contribution.month.label,
            label: c.contribution.label,
            status: c.status,
            remaining: Number(c.amount) - Number(c.paidAmount),
          })),
        }));
      },
    }),

    searchProject: tool({
      description:
        "Recherche un projet étudiant publié par titre ou mot-clé. Retourne le titre, l'auteur (nom uniquement) et le lien.",
      parameters: z.object({
        query: z.string().min(2).describe("Titre ou mot-clé du projet"),
      }),
      execute: async ({ query }) => {
        const projects = await prisma.project.findMany({
          where: {
            status: "PUBLISHED",
            OR: [
              { title: { contains: query, mode: "insensitive" } },
              { excerpt: { contains: query, mode: "insensitive" } },
              { tags: { has: query } },
            ],
          },
          select: {
            title: true,
            slug: true,
            excerpt: true,
            department: true,
            projectType: true,
            author: { select: { name: true } }, // ✅ uniquement name
          },
          take: 5,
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

    searchProjectsByAuthor: tool({
      description:
        "Liste les projets publiés par un auteur donné (nom). Utile pour répondre à « quels sont les projets de X ».",
      parameters: z.object({
        authorName: z.string().min(2),
      }),
      execute: async ({ authorName }) => {
        const projects = await prisma.project.findMany({
          where: {
            status: "PUBLISHED",
            author: { name: { contains: authorName, mode: "insensitive" } },
          },
          select: {
            title: true,
            slug: true,
            excerpt: true,
            department: true,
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
          authorName: p.author.name,
          url: `/innovation/${p.slug}`,
        }));
      },
    }),

    searchArticle: tool({
      description: "Recherche un article du blog publié par titre ou mot-clé.",
      parameters: z.object({
        query: z.string().min(2),
      }),
      execute: async ({ query }) => {
        const articles = await prisma.article.findMany({
          where: {
            status: "PUBLISHED",
            OR: [
              { title: { contains: query, mode: "insensitive" } },
              { excerpt: { contains: query, mode: "insensitive" } },
            ],
          },
          select: {
            title: true,
            slug: true,
            excerpt: true,
            author: { select: { name: true } },
          },
          take: 5,
          orderBy: { publishedAt: "desc" },
        });

        return articles.map((a) => ({
          title: a.title,
          slug: a.slug,
          excerpt: a.excerpt,
          authorName: a.author.name,
          url: `/articles/${a.slug}`,
        }));
      },
    }),

    searchPortfolio: tool({
      description:
        "Recherche un portfolio étudiant par nom ou compétence. Retourne le nom, l'accroche et le lien public.",
      parameters: z.object({
        query: z.string().min(2),
      }),
      execute: async ({ query }) => {
        const portfolios = await prisma.portfolio.findMany({
          where: {
            isPublic: true,
            OR: [
              { headline: { contains: query, mode: "insensitive" } },
              { skills: { has: query } },
              { user: { name: { contains: query, mode: "insensitive" } } },
            ],
          },
          select: {
            slug: true,
            headline: true,
            averageRating: true,
            ratingCount: true,
            user: { select: { name: true } }, // ✅ uniquement name
          },
          take: 5,
          orderBy: [{ averageRating: "desc" }, { ratingCount: "desc" }],
        });

        return portfolios.map((p) => ({
          fullName: p.user.name,
          headline: p.headline,
          averageRating: Number(p.averageRating.toFixed(1)),
          ratingCount: p.ratingCount,
          url: `/portfolio/${p.slug}`,
        }));
      },
    }),

    searchCommitteeMember: tool({
      description:
        "Recherche un membre du comité par nom. Retourne son rôle et son ministère.",
      parameters: z.object({
        name: z.string().min(2),
      }),
      execute: async ({ name }) => {
        const members = await prisma.committeeMember.findMany({
          where: { fullName: { contains: name, mode: "insensitive" } },
          select: {
            fullName: true,
            role: true,
            roleLabel: true,
            committee: { select: { year: true } },
            ministry: { select: { name: true } },
          },
          take: 5,
        });

        return members.map((m) => ({
          fullName: m.fullName,
          role: m.roleLabel ?? m.role,
          ministry: m.ministry?.name ?? null,
          committeeYear: m.committee.year,
        }));
      },
    }),
  };
}