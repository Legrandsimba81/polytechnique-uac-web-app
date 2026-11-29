// /**
//  * Seed complet pour la plateforme du Comité des Étudiants — Polytechnique
//  *
//  * Crée :
//  *  - 2 années académiques (2025-2026 CLOSED, 2026-2027 ACTIVE)
//  *  - 4 mois clôturés + 1 mois ouvert par année
//  *  - 4 promotions (L1, L2, L3, M1) × 4 départements
//  *  - ~80 étudiants avec noms congolais réalistes
//  *  - 6 contributions mensuelles avec attributions (PENDING/PARTIAL/PAID)
//  *  - 6 dépenses
//  *  - 6 catégories + 7 articles (PUBLISHED/DRAFT/ARCHIVED)
//  *  - 2 comités (ACTIVE + ARCHIVED) avec bureau et ministères
//  *  - 6 projets d'innovation (PUBLISHED/DRAFT/ARCHIVED)
//  *  - Users de test avec tous les rôles
//  *  - Likes et commentaires
//  */

// import { PrismaClient } from "@prisma/client";
// import bcrypt from "bcryptjs";

// const prisma = new PrismaClient();

// const random = (min: number, max: number) =>
//   Math.floor(Math.random() * (max - min + 1)) + min;
// const pick = <T>(arr: T[]): T => arr[random(0, arr.length - 1)];
// const daysAgo = (n: number) =>
//   new Date(Date.now() - n * 24 * 60 * 60 * 1000);
// const daysFromNow = (n: number) =>
//   new Date(Date.now() + n * 24 * 60 * 60 * 1000);

// const LAST_NAMES = [
//   "Kabeya", "Mutombo", "Nkosi", "Ilunga", "Tshibangu", "Mwamba",
//   "Kasongo", "Lukusa", "Mbala", "Ngoy", "Kalala", "Bakajika",
//   "Mbuyi", "Kanku", "Mulumba", "Kapinga", "Mukendi", "Bope",
//   "Beya", "Lubaki", "Kazadi", "Ngandu", "Mpoyi", "Lumbala",
//   "Kibwe", "Tshimanga", "Mavungu", "Tshilombo", "Bosenge", "Mabika",
// ];

// const MIDDLE_NAMES = [
//   "Jean", "Paul", "Pierre", "Jacques", "Joseph", "Albert", "Vincent",
//   "Christian", "Emmanuel", "Raphaël", "Michel", "Daniel", "Patrick",
//   "Gédéon", "Serge", "Franck",
// ];

// const FIRST_NAMES_M = [
//   "Patrick", "Jean", "Paul", "Pierre", "Jacques", "Joseph", "Albert",
//   "Vincent", "Christian", "Emmanuel", "Raphaël", "Michel", "Daniel",
//   "Serge", "Franck", "Gédéon", "David", "Samuel", "Jonathan",
// ];

// const FIRST_NAMES_F = [
//   "Marie", "Gisèle", "Grâce", "Esther", "Ruth", "Béatrice", "Chantal",
//   "Joséphine", "Mireille", "Nadine", "Christelle", "Sarah", "Rachel",
// ];

// const DEPARTMENTS = [
//   "Génie Informatique",
//   "Génie Civil",
//   "Génie Électrique",
//   "Architecture",
// ] as const;

// const DEPT_TO_ENUM = {
//   "Génie Informatique": "GENIE_INFORMATIQUE",
//   "Génie Civil": "GENIE_CIVIL",
//   "Génie Électrique": "GENIE_ELECTRIQUE",
//   Architecture: "ARCHITECTURE",
// } as const;

// async function main() {
//   console.log("\n🌱 Démarrage du seed complet\n");

//   // ═══════════════════ 1. USERS ═══════════════════
//   console.log("👥 Création des utilisateurs…");
//   const password = await bcrypt.hash("ChangeMe!2024", 12);

//   const usersData = [
//     {
//       name: "Super Admin",
//       email: process.env.SUPER_ADMIN_EMAIL ?? "superadmin@poly.edu",
//       phone: process.env.SUPER_ADMIN_PHONE ?? "+243000000000",
//       role: "SUPER_ADMIN" as const,
//     },
//     {
//       name: "Admin Test",
//       email: "admin@poly.edu",
//       phone: "+243000000001",
//       role: "ADMIN" as const,
//     },
//     {
//       name: "Trésorier Test",
//       email: "finance@poly.edu",
//       phone: "+243000000002",
//       role: "FINANCE" as const,
//     },
//     {
//       name: "Étudiant Kabeya",
//       email: "student1@poly.edu",
//       phone: "+243000000003",
//       role: "STUDENT" as const,
//     },
//     {
//       name: "Étudiante Mutombo",
//       email: "student2@poly.edu",
//       phone: "+243000000004",
//       role: "STUDENT" as const,
//     },
//     {
//       name: "Étudiant Nkosi",
//       email: "student3@poly.edu",
//       phone: "+243000000005",
//       role: "STUDENT" as const,
//     },
//     {
//       name: "Visiteur Test",
//       email: "user1@poly.edu",
//       phone: "+243000000006",
//       role: "USER" as const,
//     },
//   ];

//   const users: any[] = [];
//   for (const u of usersData) {
//     const created = await prisma.user.upsert({
//       where: { email: u.email },
//       update: {},
//       create: {
//         name: u.name,
//         email: u.email,
//         phone: u.phone,
//         passwordHash: password,
//         role: u.role,
//         emailVerified: new Date(),
//       },
//     });
//     users.push(created);
//   }
//   const superAdmin = users[0];
//   const studentUsers = users.filter((u) => u.role === "STUDENT");
//   console.log(`   ✅ ${users.length} utilisateurs (mot de passe: ChangeMe!2024)`);

//   // ═══════════════════ 2. ANNÉES ACADÉMIQUES ═══════════════════
//   console.log("\n📅 Création des années académiques…");

//   const yearClosed = await prisma.academicYear.upsert({
//     where: { label: "2025-2026" },
//     update: {},
//     create: {
//       label: "2025-2026",
//       status: "CLOSED",
//       closedAt: daysAgo(60),
//     },
//   });

//   const yearActive = await prisma.academicYear.upsert({
//     where: { label: "2026-2027" },
//     update: {},
//     create: {
//       label: "2026-2027",
//       status: "ACTIVE",
//     },
//   });

//   console.log(`   ✅ ${yearClosed.label} (CLOSED)`);
//   console.log(`   ✅ ${yearActive.label} (ACTIVE)`);

//   // ═══════════════════ 3. MOIS ═══════════════════
//   console.log("\n🗓️  Création des mois…");

//   const monthsClosed = [
//     { year: 2025, month: 9, label: "Septembre 2025" },
//     { year: 2025, month: 10, label: "Octobre 2025" },
//     { year: 2025, month: 11, label: "Novembre 2025" },
//     { year: 2025, month: 12, label: "Décembre 2025" },
//   ];

//   const closedMonths: any[] = [];
//   for (const m of monthsClosed) {
//     const created = await prisma.month.upsert({
//       where: { year_month: { year: m.year, month: m.month } },
//       update: {},
//       create: {
//         ...m,
//         status: "CLOSED",
//         closedAt: daysAgo(70),
//         academicYearId: yearClosed.id,
//       },
//     });
//     closedMonths.push(created);
//   }

//   // Année active : Septembre 2026 (clôturé) + Octobre 2026 (ouvert)
//   const septActive = await prisma.month.upsert({
//     where: { year_month: { year: 2026, month: 9 } },
//     update: {},
//     create: {
//       year: 2026,
//       month: 9,
//       label: "Septembre 2026",
//       status: "CLOSED",
//       closedAt: daysAgo(30),
//       academicYearId: yearActive.id,
//     },
//   });

//   const octActive = await prisma.month.upsert({
//     where: { year_month: { year: 2026, month: 10 } },
//     update: {},
//     create: {
//       year: 2026,
//       month: 10,
//       label: "Octobre 2026",
//       status: "OPEN",
//       academicYearId: yearActive.id,
//     },
//   });

//   console.log(`   ✅ ${closedMonths.length} mois clôturés (2025-2026)`);
//   console.log(`   ✅ ${septActive.label} (CLOSED) + ${octActive.label} (OPEN)`);

//   // ═══════════════════ 4. PROMOTIONS + DÉPARTEMENTS + ÉTUDIANTS ═══════════════════
//   console.log("\n🎓 Création des promotions et étudiants…");

//   const promotionsData = [
//     { name: "Licence 1", academicYear: "2025-2026" },
//     { name: "Licence 2", academicYear: "2025-2026" },
//     { name: "Licence 3", academicYear: "2025-2026" },
//     { name: "Master 1", academicYear: "2025-2026" },
//   ];

//   const promotions: any[] = [];
//   for (const p of promotionsData) {
//     const exists = await prisma.promotion.findFirst({
//       where: { academicYear: p.academicYear, name: p.name },
//     });
//     const promo =
//       exists ??
//       (await prisma.promotion.create({
//         data: p,
//       }));
//     promotions.push(promo);
//   }

//   const allStudents: any[] = [];

//   for (const promo of promotions) {
//     for (const deptName of DEPARTMENTS) {
//       const department = await prisma.department.upsert({
//         where: {
//           promotionId_name: {
//             promotionId: promo.id,
//             name: deptName,
//           },
//         },
//         update: {},
//         create: {
//           name: deptName,
//           promotionId: promo.id,
//         },
//       });

//       // 4-6 étudiants par département
//       const count = random(4, 6);
//       for (let i = 0; i < count; i++) {
//         const gender = Math.random() > 0.4 ? "M" : "F";
//         const firstName = gender === "M" ? pick(FIRST_NAMES_M) : pick(FIRST_NAMES_F);
//         const lastName = pick(LAST_NAMES);
//         const middleName = Math.random() > 0.3 ? pick(MIDDLE_NAMES) : null;

//         // Éviter les doublons exacts
//         const dup = await prisma.student.findFirst({
//           where: {
//             departmentId: department.id,
//             lastName,
//             firstName,
//             middleName,
//           },
//         });
//         if (dup) {
//           allStudents.push(dup);
//           continue;
//         }

//         const student = await prisma.student.create({
//           data: {
//             lastName,
//             middleName,
//             firstName,
//             departmentId: department.id,
//             promotionId: promo.id,
//           },
//         });
//         allStudents.push(student);
//       }
//     }
//   }

//   console.log(
//     `   ✅ ${promotions.length} promotions × ${DEPARTMENTS.length} départements = ${allStudents.length} étudiants`
//   );

//   // ═══════════════════ 5. CONTRIBUTIONS + ATTRIBUTIONS ═══════════════════
//   console.log("\n💰 Création des contributions et attributions…");

//   // Fonction utilitaire : crée une contribution et ses attributions
//   async function createContribution({
//     label,
//     amount,
//     monthId,
//     academicYearId,
//     paidRatio, // % d'étudiants qui paient intégralement
//     partialRatio, // % d'étudiants qui paient partiellement
//     rolloverFromPrevious = false, // si true, calcule la dette reportée
//   }: {
//     label: string;
//     amount: number;
//     monthId: string;
//     academicYearId: string;
//     paidRatio: number;
//     partialRatio: number;
//     rolloverFromPrevious?: boolean;
//   }) {
//     const existing = await prisma.contribution.findFirst({
//       where: { label, monthId },
//     });
//     if (existing) return existing;

//     const contribution = await prisma.contribution.create({
//       data: {
//         label,
//         amount,
//         frequency: "MONTHLY",
//         monthId,
//         createdById: superAdmin.id,
//       },
//     });

//     // Calculer les dettes reportées si demandé
//     let debtMap = new Map<string, number>();
//     if (rolloverFromPrevious) {
//       for (const student of allStudents) {
//         const unpaidPast = await prisma.studentContribution.findMany({
//           where: {
//             studentId: student.id,
//             status: { not: "PAID" },
//             contribution: {
//               month: { status: "CLOSED", academicYearId },
//             },
//           },
//         });
//         const debt = unpaidPast.reduce(
//           (s, sc) => s + Number(sc.amount) - Number(sc.paidAmount),
//           0
//         );
//         debtMap.set(student.id, debt);
//         if (unpaidPast.length > 0) {
//           await prisma.studentContribution.updateMany({
//             where: { id: { in: unpaidPast.map((u) => u.id) } },
//             data: { rolledOverAt: new Date() },
//           });
//         }
//       }
//     }

//     // Attributions
//     for (const student of allStudents) {
//       const carriedDebt = debtMap.get(student.id) ?? 0;
//       const total = amount + carriedDebt;
//       const r = Math.random();
//       let paidAmount = 0;
//       let status: "PENDING" | "PARTIAL" | "PAID" = "PENDING";

//       if (r < paidRatio) {
//         paidAmount = total;
//         status = "PAID";
//       } else if (r < paidRatio + partialRatio) {
//         paidAmount = Math.round(total * (0.3 + Math.random() * 0.4));
//         status = "PARTIAL";
//       }

//       await prisma.studentContribution.create({
//         data: {
//           contributionId: contribution.id,
//           studentId: student.id,
//           baseAmount: amount,
//           carriedDebt,
//           amount: total,
//           paidAmount,
//           status,
//           paidAt: status === "PAID" ? daysAgo(random(1, 30)) : null,
//         },
//       });
//     }

//     return contribution;
//   }

//   // 2025-2026 : 4 mois clôturés avec des paiements décroissants
//   const oldContributions = [
//     { month: closedMonths[0], label: "Cotisation Septembre 2025", paid: 0.7, partial: 0.15 },
//     { month: closedMonths[1], label: "Cotisation Octobre 2025", paid: 0.6, partial: 0.2 },
//     { month: closedMonths[2], label: "Cotisation Novembre 2025", paid: 0.5, partial: 0.2 },
//     { month: closedMonths[3], label: "Cotisation Décembre 2025", paid: 0.55, partial: 0.15 },
//   ];

//   for (const c of oldContributions) {
//     await createContribution({
//       label: c.label,
//       amount: 5000,
//       monthId: c.month.id,
//       academicYearId: yearClosed.id,
//       paidRatio: c.paid,
//       partialRatio: c.partial,
//     });
//   }
//   console.log(`   ✅ ${oldContributions.length} contributions en 2025-2026`);

//   // 2026-2027 : Septembre 2026 (avec rollover)
//   await createContribution({
//     label: "Cotisation Septembre 2026",
//     amount: 6000,
//     monthId: septActive.id,
//     academicYearId: yearActive.id,
//     paidRatio: 0.4,
//     partialRatio: 0.25,
//     rolloverFromPrevious: true,
//   });

//   // Octobre 2026 (mois ouvert, avec rollover depuis septembre 2026)
//   await createContribution({
//     label: "Cotisation Octobre 2026",
//     amount: 6000,
//     monthId: octActive.id,
//     academicYearId: yearActive.id,
//     paidRatio: 0.3,
//     partialRatio: 0.2,
//     rolloverFromPrevious: true,
//   });

//   console.log(`   ✅ 2 contributions en 2026-2027 (avec dettes reportées)`);

//   // ═══════════════════ 6. DÉPENSES ═══════════════════
//   console.log("\n🧾 Création des dépenses…");

//   const expensesClosed = [
//     { label: "Fournitures de bureau", amount: 15000, description: "Papeterie, imprimante" },
//     { label: "Organisation journée d'intégration", amount: 45000, description: "Location salle, sono" },
//     { label: "Transport équipe sportive", amount: 25000, description: "Match inter-facultés" },
//     { label: "Achat matériel informatique", amount: 80000, description: "2 ordinateurs portables" },
//     { label: "Rafraîchissements réunion ministres", amount: 8000, description: "Réunion mensuelle" },
//   ];

//   for (const e of expensesClosed) {
//     const exists = await prisma.expense.findFirst({ where: { label: e.label } });
//     if (!exists) {
//       await prisma.expense.create({
//         data: {
//           ...e,
//           date: daysAgo(random(30, 90)),
//           academicYearId: yearClosed.id,
//           createdById: superAdmin.id,
//         },
//       });
//     }
//   }

//   const expensesActive = [
//     { label: "Achat de badges comité", amount: 12000, description: "Badges 2026-2027" },
//     { label: "Photocopies supports de cours", amount: 5000, description: "Polycopiés" },
//   ];

//   for (const e of expensesActive) {
//     const exists = await prisma.expense.findFirst({ where: { label: e.label } });
//     if (!exists) {
//       await prisma.expense.create({
//         data: {
//           ...e,
//           date: daysAgo(random(1, 20)),
//           academicYearId: yearActive.id,
//           createdById: superAdmin.id,
//         },
//       });
//     }
//   }

//   console.log(`   ✅ ${expensesClosed.length + expensesActive.length} dépenses`);

//   // ═══════════════════ 7. CATÉGORIES + ARTICLES ═══════════════════
//   console.log("\n📰 Création des catégories et articles…");

//   const categoriesData = [
//     { name: "Actualités", slug: "actualites", color: "#3b82f6", displayOrder: 1 },
//     { name: "Communiqués", slug: "communiques", color: "#ef4444", displayOrder: 2 },
//     { name: "Événements", slug: "evenements", color: "#f59e0b", displayOrder: 3 },
//     { name: "Innovations & Projets", slug: "innovations", color: "#8b5cf6", displayOrder: 4 },
//     { name: "Vie estudiantine", slug: "vie-estudiantine", color: "#10b981", displayOrder: 5 },
//     { name: "Finance & Transparence", slug: "finance-transparence", color: "#06b6d4", displayOrder: 6 },
//   ];

//   const categories: any[] = [];
//   for (const c of categoriesData) {
//     const cat = await prisma.category.upsert({
//       where: { slug: c.slug },
//       update: {},
//       create: c,
//     });
//     categories.push(cat);
//   }

//   const articlesData = [
//     {
//       title: "Mot du Délégué : Voici le nouveau Comité des Étudiants 2025-2027",
//       slug: "mot-du-delegue-comite-2025-2027",
//       excerpt:
//         "Chers camarades étudiants, c'est avec un immense honneur et une profonde responsabilité que je prends la parole aujourd'hui pour vous présenter le nouveau Comité des Étudiants.",
//       content:
//         "<h1>Mot du Délégué</h1><p>Chers camarades, c'est avec un immense honneur que je prends la parole aujourd'hui pour vous présenter le nouveau Comité des Étudiants pour le mandat 2025-2027.</p><p>Cette équipe est engagée, compétente et déterminée à défendre vos intérêts et à faire rayonner notre faculté.</p><h2>Nos axes prioritaires</h2><ul><li>Transparence financière totale</li><li>Défense des droits académiques</li><li>Professionnalisation et innovation</li><li>Vie estudiantine épanouie</li></ul>",
//       categoryId: categories[1].id, // Communiqués
//       status: "PUBLISHED",
//       publishedAt: daysAgo(55),
//     },
//     {
//       title: "Journée portes ouvertes 2026 : un succès retentissant",
//       slug: "journee-portes-ouvertes-2026",
//       excerpt:
//         "Plus de 500 visiteurs ont découvert les projets et les laboratoires de la Faculté de Polytechnique lors de la journée portes ouvertes.",
//       content:
//         "<h1>Journée portes ouvertes 2026</h1><p>Plus de 500 visiteurs ont pu découvrir les laboratoires et les projets innovants de la Faculté.</p><p>Merci à tous les étudiants et enseignants mobilisés.</p>",
//       categoryId: categories[2].id, // Événements
//       status: "PUBLISHED",
//       publishedAt: daysAgo(20),
//     },
//     {
//       title: "Nouveau projet IoT : gestion intelligente de l'eau du campus",
//       slug: "projet-iot-gestion-eau-campus",
//       excerpt:
//         "Des étudiants en génie informatique et génie civil s'associent pour concevoir un système de gestion intelligente de l'eau du campus.",
//       content:
//         "<h1>Projet IoT : gestion intelligente de l'eau</h1><p>Un projet multidisciplinaire porté par des étudiants en génie informatique et génie civil.</p><h2>Objectifs</h2><ul><li>Détection des fuites en temps réel</li><li>Optimisation de la consommation</li><li>Interface de monitoring</li></ul>",
//       categoryId: categories[3].id, // Innovations
//       status: "PUBLISHED",
//       publishedAt: daysAgo(10),
//     },
//     {
//       title: "Transparence financière : rapport du mois d'octobre 2026",
//       slug: "transparence-financiere-octobre-2026",
//       excerpt:
//         "Découvrez le rapport détaillé des cotisations, dépenses et de l'état de la caisse pour le mois d'octobre 2026.",
//       content:
//         "<h1>Rapport financier — Octobre 2026</h1><p>Conformément à notre engagement de transparence, voici le rapport détaillé du mois écoulé.</p><h2>Synthèse</h2><p>Retrouvez tous les détails sur notre page Finance.</p>",
//       categoryId: categories[5].id, // Finance
//       status: "PUBLISHED",
//       publishedAt: daysAgo(5),
//     },
//     {
//       title: "Tournoi inter-facultés : Polytechnique remporte la coupe",
//       slug: "tournoi-inter-facultes-polytechnique-remporte",
//       excerpt:
//         "L'équipe de football de Polytechnique a remporté le tournoi inter-facultés 2026 pour la deuxième année consécutive.",
//       content:
//         "<h1>Victoire au tournoi inter-facultés</h1><p>Nos étudiants sportifs ont brillé ce week-end. Félicitations à toute l'équipe !</p>",
//       categoryId: categories[4].id, // Vie estudiantine
//       status: "PUBLISHED",
//       publishedAt: daysAgo(2),
//     },
//     {
//       title: "Projet en cours de rédaction",
//       slug: "projet-en-cours-redaction",
//       excerpt: "Article brouillon pour tester le filtre admin",
//       content: "<p>Brouillon en cours de rédaction…</p>",
//       categoryId: categories[0].id,
//       status: "DRAFT",
//       publishedAt: null,
//     },
//     {
//       title: "Ancien communiqué de 2024 (archivé)",
//       slug: "ancien-communique-2024",
//       excerpt: "Communiqué de l'ancien comité, conservé à titre historique.",
//       content:
//         "<h1>Communiqué historique</h1><p>Ce communiqué fait partie de l'historique du comité.</p>",
//       categoryId: categories[1].id,
//       status: "ARCHIVED",
//       publishedAt: daysAgo(400),
//     },
//   ];

//   for (const a of articlesData) {
//     const exists = await prisma.article.findUnique({ where: { slug: a.slug } });
//     if (!exists) {
//       await prisma.article.create({
//         data: {
//           ...a,
//           status: a.status as any,
//           authorId: superAdmin.id,
//         },
//       });
//     }
//   }

//   console.log(`   ✅ ${categories.length} catégories, ${articlesData.length} articles`);

//   // ═══════════════════ 8. COMITÉS ═══════════════════
//   console.log("\n🏛️  Création des comités…");

//   const committeeClosed = await prisma.committee.upsert({
//     where: { year: "2023-2025" },
//     update: {},
//     create: {
//       name: "Comité des Étudiants 2023-2025",
//       year: "2023-2025",
//       status: "ARCHIVED",
//       archivedAt: daysAgo(500),
//     },
//   });

//   const committeeActive = await prisma.committee.upsert({
//     where: { year: "2025-2027" },
//     update: {},
//     create: {
//       name: "Comité des Étudiants 2025-2027",
//       year: "2025-2027",
//       status: "ACTIVE",
//     },
//   });

//   // Ministères standards
//   const ministriesData = [
//     { kind: "PLAN_FINANCE", name: "Plan et Finance", order: 1 },
//     { kind: "AFFAIRES_SOCIALES", name: "Affaires Sociales", order: 2 },
//     { kind: "COMMUNICATION", name: "Communication", order: 3 },
//     { kind: "CULTURE_ART", name: "Culture et Art", order: 4 },
//     { kind: "SPORT_LOISIR", name: "Sport et Loisir", order: 5 },
//     { kind: "DEFENSE", name: "Défense", order: 6 },
//     { kind: "LITURGIE", name: "Liturgie", order: 7 },
//     { kind: "AFFAIRES_SCIENTIFIQUES", name: "Affaires Scientifiques", order: 8 },
//     { kind: "LOGISTIQUE", name: "Logistique", order: 9 },
//   ] as const;

//   for (const committee of [committeeClosed, committeeActive]) {
//     for (const m of ministriesData) {
//       const exists = await prisma.ministry.findFirst({
//         where: { committeeId: committee.id, name: m.name },
//       });
//       if (!exists) {
//         await prisma.ministry.create({
//           data: {
//             committeeId: committee.id,
//             name: m.name,
//             kind: m.kind as any,
//             displayOrder: m.order,
//           },
//         });
//       }
//     }
//   }

//   // Membres du bureau pour le comité actif
//   const bureauActive = [
//     { role: "DELEGUE", fullName: "Patrick Kabeya", email: "delegue@poly.edu", phone: "+243990000001" },
//     { role: "DIR_CAB", fullName: "Marie Mutombo", email: "dircab@poly.edu", phone: "+243990000002" },
//     { role: "VICE_DELEGUE", fullName: "Jean Nkosi", email: "vice@poly.edu", phone: "+243990000003" },
//     { role: "SECRETAIRE_GENERAL", fullName: "Grâce Ilunga", email: "sg@poly.edu", phone: "+243990000004" },
//     { role: "TRESORIER", fullName: "Christian Tshibangu", email: "tresorier@poly.edu", phone: "+243990000005" },
//   ] as const;

//   for (const m of bureauActive) {
//     const exists = await prisma.committeeMember.findFirst({
//       where: { committeeId: committeeActive.id, role: m.role },
//     });
//     if (!exists) {
//       await prisma.committeeMember.create({
//         data: {
//           committeeId: committeeActive.id,
//           fullName: m.fullName,
//           role: m.role as any,
//           email: m.email,
//           phone: m.phone,
//           bio: "Membre du bureau exécutif du Comité 2025-2027.",
//         },
//       });
//     }
//   }

//   // Ministres pour le comité actif
//   const ministriesActive = await prisma.ministry.findMany({
//     where: { committeeId: committeeActive.id },
//   });

//   for (const ministry of ministriesActive) {
//     // Ministre
//     const existingMin = await prisma.committeeMember.findFirst({
//       where: { committeeId: committeeActive.id, ministryId: ministry.id, role: "MINISTRE" },
//     });
//     if (!existingMin) {
//       await prisma.committeeMember.create({
//         data: {
//           committeeId: committeeActive.id,
//           ministryId: ministry.id,
//           fullName: `${pick(FIRST_NAMES_M)} ${pick(LAST_NAMES)}`,
//           role: "MINISTRE",
//           bio: `Ministre — ${ministry.name}`,
//         },
//       });
//     }
//     // Vice-ministre
//     const existingVice = await prisma.committeeMember.findFirst({
//       where: { committeeId: committeeActive.id, ministryId: ministry.id, role: "VICE_MINISTRE" },
//     });
//     if (!existingVice) {
//       await prisma.committeeMember.create({
//         data: {
//           committeeId: committeeActive.id,
//           ministryId: ministry.id,
//           fullName: `${pick(FIRST_NAMES_F)} ${pick(LAST_NAMES)}`,
//           role: "VICE_MINISTRE",
//           bio: `Vice-Ministre — ${ministry.name}`,
//         },
//       });
//     }
//   }

//   // Bureau pour le comité archivé (3 membres seulement)
//   const bureauOld = [
//     { role: "DELEGUE", fullName: "Ancien Délégué Test" },
//     { role: "TRESORIER", fullName: "Ancien Trésorier Test" },
//     { role: "SECRETAIRE_GENERAL", fullName: "Ancien SG Test" },
//   ] as const;

//   for (const m of bureauOld) {
//     const exists = await prisma.committeeMember.findFirst({
//       where: { committeeId: committeeClosed.id, role: m.role },
//     });
//     if (!exists) {
//       await prisma.committeeMember.create({
//         data: {
//           committeeId: committeeClosed.id,
//           fullName: m.fullName,
//           role: m.role as any,
//         },
//       });
//     }
//   }

//   const activeMembersCount = await prisma.committeeMember.count({
//     where: { committeeId: committeeActive.id },
//   });
//   const oldMembersCount = await prisma.committeeMember.count({
//     where: { committeeId: committeeClosed.id },
//   });

//   console.log(`   ✅ Comité actif (${activeMembersCount} membres) + comité archivé (${oldMembersCount} membres)`);

//   // ═══════════════════ 9. PROJETS D'INNOVATION ═══════════════════
//   console.log("\n💡 Création des projets d'innovation…");

//   const projectsData = [
//     {
//       slug: "plateforme-gestion-cotisations",
//       title: "Plateforme de gestion des cotisations étudiantes",
//       excerpt:
//         "Une application web complète pour gérer les cotisations mensuelles, le suivi des dettes et les dépenses du comité.",
//       content:
//         "<h1>Gestion des cotisations</h1><p>Application web pour automatiser la gestion financière du comité étudiant.</p><h2>Technologies</h2><ul><li>Next.js 16</li><li>PostgreSQL</li><li>Prisma ORM</li></ul>",
//       department: "GENIE_INFORMATIQUE" as const,
//       projectType: "app-web",
//       tags: ["Next.js", "PostgreSQL", "Prisma", "TypeScript"],
//       metadata: {
//         technologies: ["Next.js", "React", "TailwindCSS"],
//         langages: ["TypeScript"],
//         database: "PostgreSQL",
//         hosting: "Vercel",
//         platforms: ["Web"],
//       },
//       links: { github: "https://github.com/example/cotisations", website: "https://exemple.vercel.app" },
//       status: "PUBLISHED" as const,
//       authorId: studentUsers[0]?.id ?? superAdmin.id,
//       publishedAt: daysAgo(15),
//     },
//     {
//       slug: "systeme-iot-eau-campus",
//       title: "Système IoT de gestion intelligente de l'eau",
//       excerpt:
//         "Capteurs connectés pour détecter les fuites et optimiser la consommation d'eau du campus universitaire.",
//       content:
//         "<h1>IoT Gestion de l'eau</h1><p>Prototype de capteurs ESP32 pour monitorer la consommation d'eau en temps réel.</p>",
//       department: "GENIE_INFORMATIQUE" as const,
//       projectType: "iot",
//       tags: ["IoT", "ESP32", "Arduino", "MQTT"],
//       metadata: {
//         technologies: ["ESP32", "MQTT", "Node-RED"],
//         langages: ["C++", "Python"],
//         database: "InfluxDB",
//         hosting: "Raspberry Pi local",
//         platforms: ["Embedded"],
//       },
//       links: { github: "https://github.com/example/iot-eau" },
//       status: "PUBLISHED" as const,
//       authorId: studentUsers[1]?.id ?? superAdmin.id,
//       publishedAt: daysAgo(8),
//     },
//     {
//       slug: "maquette-batiment-durable",
//       title: "Maquette 3D d'un bâtiment durable à Kinshasa",
//       excerpt:
//         "Conception architecturale d'un bâtiment bioclimatique intégrant des solutions passives de refroidissement.",
//       content:
//         "<h1>Bâtiment durable</h1><p>Proposition architecturale pour un immeuble résidentiel durable adapté au climat de Kinshasa.</p>",
//       department: "ARCHITECTURE" as const,
//       projectType: "residentiel",
//       tags: ["Architecture durable", "Bioclimatique", "Kinshasa"],
//       metadata: {
//         surface: 2500,
//         location: "Kinshasa, Gombe",
//         software: ["AutoCAD", "Revit", "SketchUp"],
//         year: 2026,
//         scale: "APS",
//         materials: ["Béton", "Bois", "Verre"],
//       },
//       links: {},
//       status: "PUBLISHED" as const,
//       authorId: studentUsers[2]?.id ?? superAdmin.id,
//       publishedAt: daysAgo(12),
//     },
//     {
//       slug: "pont-pieton-moderne",
//       title: "Conception d'un pont piéton en béton précontraint",
//       excerpt:
//         "Étude structurelle complète d'un pont piéton de 80 m de portée pour franchir une rivière urbaine.",
//       content:
//         "<h1>Pont piéton</h1><p>Dimensionnement complet d'un pont piéton en béton précontraint selon les Eurocodes.</p>",
//       department: "GENIE_CIVIL" as const,
//       projectType: "pont",
//       tags: ["Génie civil", "Pont", "Eurocode", "Béton précontraint"],
//       metadata: {
//         dimensions: "80 m de portée, 4 m de largeur",
//         capacity: "300 personnes",
//         software: ["Robot", "SAP2000", "AutoCAD Civil 3D"],
//         norms: ["Eurocode 2", "Eurocode 8"],
//         materials: ["Béton précontraint", "Acier"],
//         studyPeriod: "2025-2026",
//       },
//       links: {},
//       status: "PUBLISHED" as const,
//       authorId: studentUsers[0]?.id ?? superAdmin.id,
//       publishedAt: daysAgo(6),
//     },
//     {
//       slug: "installation-solaire-autonome",
//       title: "Installation solaire autonome pour zones rurales",
//       excerpt:
//         "Système photovoltaïque off-grid dimensionné pour alimenter un dispensaire rural de 20 kW.",
//       content:
//         "<h1>Installation solaire</h1><p>Dimensionnement d'une installation photovoltaïque autonome pour un dispensaire.</p>",
//       department: "GENIE_ELECTRIQUE" as const,
//       projectType: "solaire",
//       tags: ["Énergie solaire", "Off-grid", "Photovoltaïque"],
//       metadata: {
//         power: "20 kW",
//         voltage: "220 V / 380 V",
//         components: ["Panneaux 400W", "Onduleur hybride", "Batteries LiFePO4"],
//         software: ["PVsyst", "MATLAB"],
//         norms: ["IEC 62548"],
//       },
//       links: {},
//       status: "PUBLISHED" as const,
//       authorId: studentUsers[1]?.id ?? superAdmin.id,
//       publishedAt: daysAgo(3),
//     },
//     {
//       slug: "projet-brouillon-test",
//       title: "Projet brouillon (test)",
//       excerpt: "Ce projet est en brouillon — visible uniquement par son auteur.",
//       content: "<p>Brouillon en cours de rédaction…</p>",
//       department: "GENIE_INFORMATIQUE" as const,
//       projectType: "app-mobile",
//       tags: ["Flutter"],
//       metadata: { technologies: ["Flutter"], langages: ["Dart"] },
//       links: {},
//       status: "DRAFT" as const,
//       authorId: studentUsers[0]?.id ?? superAdmin.id,
//       publishedAt: daysAgo(1),
//     },
//     {
//       slug: "projet-archive-test",
//       title: "Projet archivé (test historique)",
//       excerpt: "Projet archivé par un admin, conservé à titre historique.",
//       content: "<p>Projet archivé.</p>",
//       department: "GENIE_ELECTRIQUE" as const,
//       projectType: "automatisation",
//       tags: ["PLC", "Automatisation"],
//       metadata: { power: "5 kW", software: ["TIA Portal"] },
//       links: {},
//       status: "ARCHIVED" as const,
//       authorId: studentUsers[2]?.id ?? superAdmin.id,
//       publishedAt: daysAgo(200),
//     },
//   ];

//   for (const p of projectsData) {
//     const exists = await prisma.project.findUnique({ where: { slug: p.slug } });
//     if (!exists) {
//       await prisma.project.create({
//         data: {
//           slug: p.slug,
//           title: p.title,
//           excerpt: p.excerpt,
//           content: p.content,
//           department: p.department,
//           projectType: p.projectType,
//           tags: p.tags,
//           metadata: p.metadata,
//           links: p.links,
//           status: p.status,
//           publishedAt: p.publishedAt,
//           authorId: p.authorId,
//         },
//       });
//     }
//   }

//   console.log(`   ✅ ${projectsData.length} projets d'innovation`);

//   // ═══════════════════ 10. LIKES & COMMENTAIRES ═══════════════════
//   console.log("\n❤️  Création des likes et commentaires…");

//   // Likes sur les articles
//   const publishedArticles = await prisma.article.findMany({
//     where: { status: "PUBLISHED" },
//   });

//   let totalLikes = 0;
//   let totalComments = 0;

//   for (const article of publishedArticles) {
//     for (const user of users.slice(0, 4)) {
//       const exists = await prisma.articleLike.findUnique({
//         where: { articleId_userId: { articleId: article.id, userId: user.id } },
//       });
//       if (!exists) {
//         await prisma.articleLike.create({
//           data: { articleId: article.id, userId: user.id },
//         });
//         totalLikes++;
//       }
//     }

//     // 1-3 commentaires par article
//     const commentCount = random(1, 3);
//     for (let i = 0; i < commentCount; i++) {
//       const user = pick(users.slice(1, 5));
//       const content = pick([
//         "Excellent article, merci pour le partage !",
//         "Bravo à toute l'équipe 👏",
//         "Très intéressant, continuez comme ça.",
//         "Une belle initiative pour notre faculté.",
//         "Merci pour la transparence, c'est très apprécié.",
//       ]);
//       await prisma.articleComment.create({
//         data: { articleId: article.id, authorId: user.id, content },
//       });
//       totalComments++;
//     }
//   }

//   // Likes sur les projets publiés
//   const publishedProjects = await prisma.project.findMany({
//     where: { status: "PUBLISHED" },
//   });

//   for (const project of publishedProjects) {
//     for (const user of users.slice(0, 4)) {
//       const exists = await prisma.projectLike.findUnique({
//         where: { projectId_userId: { projectId: project.id, userId: user.id } },
//       });
//       if (!exists) {
//         await prisma.projectLike.create({
//           data: { projectId: project.id, userId: user.id },
//         });
//         totalLikes++;
//       }
//     }

//     const commentCount = random(1, 2);
//     for (let i = 0; i < commentCount; i++) {
//       const user = pick(users.slice(1, 5));
//       const content = pick([
//         "Projet très prometteur, bravo !",
//         "Félicitations pour ce travail.",
//         "Impressionnant, j'aimerais en savoir plus.",
//         "Une belle démonstration du talent de nos étudiants.",
//       ]);
//       await prisma.projectComment.create({
//         data: { projectId: project.id, authorId: user.id, content },
//       });
//       totalComments++;
//     }
//   }

//   console.log(`   ✅ ${totalLikes} likes, ${totalComments} commentaires`);

//   // ═══════════════════ RÉSUMÉ ═══════════════════
//   console.log("\n╔═══════════════════════════════════════════════════╗");
//   console.log("║           ✅ SEED TERMINÉ AVEC SUCCÈS             ║");
//   console.log("╚═══════════════════════════════════════════════════╝\n");
//   console.log("🔑 Comptes de test (mot de passe : ChangeMe!2024)");
//   console.log("   ─────────────────────────────────────────────");
//   console.log("   SUPER_ADMIN  → superadmin@poly.edu");
//   console.log("   ADMIN        → admin@poly.edu");
//   console.log("   FINANCE      → finance@poly.edu");
//   console.log("   STUDENT      → student1@poly.edu");
//   console.log("   STUDENT      → student2@poly.edu");
//   console.log("   STUDENT      → student3@poly.edu");
//   console.log("   USER         → user1@poly.edu");
//   console.log("\n📊 Données créées :");
//   console.log(`   • 2 années académiques (2025-2026 CLOSED, 2026-2027 ACTIVE)`);
//   console.log(`   • 6 mois (4 clôturés + 1 clôturé actif + 1 ouvert)`);
//   console.log(`   • ${promotions.length} promotions × 4 départements`);
//   console.log(`   • ${allStudents.length} étudiants`);
//   console.log(`   • 6 contributions avec dettes reportées`);
//   console.log(`   • 7 dépenses`);
//   console.log(`   • 6 catégories + 7 articles`);
//   console.log(`   • 2 comités (1 actif complet + 1 archivé)`);
//   console.log(`   • 7 projets d'innovation`);
//   console.log(`   • ${totalLikes} likes + ${totalComments} commentaires\n`);
// }

// main()
//   .catch((e) => {
//     console.error("\n❌ Erreur lors du seed :\n", e);
//     process.exit(1);
//   })
//   .finally(async () => {
//     await prisma.$disconnect();
//   });