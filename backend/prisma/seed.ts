import {
  AuditActionType,
  PrismaClient,
  ReportStatus,
  ReviewModerationStatus,
  ScamCategory,
  UserRole,
  VerificationStatus,
} from '@prisma/client';
import bcrypt from 'bcrypt';
import { recalculateEmployerTrust } from '../src/utils/trustScore';

const prisma = new PrismaClient();

async function main() {
  console.log('Seeding Internship Scam Reporting & Employer Trust Registry...');

  const adminPasswordHash = await bcrypt.hash('AdminTrust#2026', 12);
  const studentPasswordHash = await bcrypt.hash('StudentSafe#2026', 12);

  const admin = await prisma.user.upsert({
    where: { email: 'admin@trustregistry.edu' },
    update: {},
    create: {
      email: 'admin@trustregistry.edu',
      passwordHash: adminPasswordHash,
      fullName: 'Dr. Elena Vance',
      role: UserRole.ADMIN,
      university: 'Trust Registry Moderation Board',
    },
  });

  const student1 = await prisma.user.upsert({
    where: { email: 'arjun.mehta@stanford.edu' },
    update: {},
    create: {
      email: 'arjun.mehta@stanford.edu',
      passwordHash: studentPasswordHash,
      fullName: 'Arjun Mehta',
      role: UserRole.STUDENT,
      university: 'Stanford University',
      graduationYear: 2027,
    },
  });

  const student2 = await prisma.user.upsert({
    where: { email: 'maya.lin@berkeley.edu' },
    update: {},
    create: {
      email: 'maya.lin@berkeley.edu',
      passwordHash: studentPasswordHash,
      fullName: 'Maya Lin',
      role: UserRole.STUDENT,
      university: 'UC Berkeley',
      graduationYear: 2026,
    },
  });

  const student3 = await prisma.user.upsert({
    where: { email: 'liam.oconnor@mit.edu' },
    update: {},
    create: {
      email: 'liam.oconnor@mit.edu',
      passwordHash: studentPasswordHash,
      fullName: 'Liam O’Connor',
      role: UserRole.STUDENT,
      university: 'MIT',
      graduationYear: 2027,
    },
  });

  const employersData = [
    {
      name: 'CloudScale Systems Inc.',
      slug: 'cloudscale-systems-inc',
      domain: 'cloudscalesystems.io',
      website: 'https://cloudscalesystems.io',
      industry: 'Cloud Infrastructure',
      headquarters: 'San Francisco, CA',
      companySize: '500-1,000',
      registrationNumber: 'DE-CORP-8849201',
      description:
        'Enterprise cloud orchestration and observability platform offering paid summer engineering and product internships with dedicated mentorship.',
      verificationStatus: VerificationStatus.VERIFIED_EMPLOYER,
      verificationNotes: 'Corporate registration, official domain DNS, and university career-center partnership verified.',
      verifiedAt: new Date('2026-08-15T10:00:00Z'),
    },
    {
      name: 'Meridian BioHealth Labs',
      slug: 'meridian-biohealth-labs',
      domain: 'meridianbio.com',
      website: 'https://meridianbio.com',
      industry: 'Biotechnology',
      headquarters: 'Boston, MA',
      companySize: '200-500',
      registrationNumber: 'MA-BIO-441092',
      description:
        'Genomic data analytics and clinical research organization hosting bioinformatics and data science internship cohorts.',
      verificationStatus: VerificationStatus.VERIFIED_EMPLOYER,
      verificationNotes: 'Verified business registration and HR recruiting domain.',
      verifiedAt: new Date('2026-09-02T14:30:00Z'),
    },
    {
      name: 'Apex Global Talent Solutions',
      slug: 'apex-global-talent-solutions',
      domain: 'apexglobaltalent-hr.com',
      website: 'https://apexglobaltalent-hr.com',
      industry: 'Staffing & Consulting',
      headquarters: 'Unknown / Remote',
      companySize: '1-50',
      registrationNumber: null,
      description:
        'Purports to offer remote software and data analyst internships globally. Multiple verified incidents confirm upfront training/certificate fee demands.',
      verificationStatus: VerificationStatus.HIGH_RISK_WARNING,
      verificationNotes:
        'High Risk Warning issued following verified registration-fee scam evidence and non-existent corporate registration.',
    },
    {
      name: 'NovaSpark Digital Academy',
      slug: 'novaspark-digital-academy',
      domain: 'novasparkacademy.org',
      website: 'https://novasparkacademy.org',
      industry: 'EdTech',
      headquarters: 'Austin, TX',
      companySize: '10-50',
      registrationNumber: 'TX-LLC-992014',
      description:
        'Digital marketing and web development training firm recruiting student interns via campus job boards.',
      verificationStatus: VerificationStatus.CAUTION_ADVISORY,
      verificationNotes:
        'Caution advisory issued due to verified incident regarding unpaid client-billable work misrepresented as paid training.',
    },
    {
      name: 'Vanguard FinTech Partners',
      slug: 'vanguard-fintech-partners',
      domain: 'vanguardfintech.co',
      website: 'https://vanguardfintech.co',
      industry: 'Financial Technology',
      headquarters: 'New York, NY',
      companySize: '100-250',
      registrationNumber: 'NY-FIN-330219',
      description:
        'Payments API and treasury automation startup recruiting software, security, and risk-analysis interns.',
      verificationStatus: VerificationStatus.VERIFIED_EMPLOYER,
      verificationNotes: 'Verified corporate entity and payroll internship program.',
      verifiedAt: new Date('2026-09-20T09:15:00Z'),
    },
    {
      name: 'QuantumBridge AI Corp',
      slug: 'quantumbridge-ai-corp',
      domain: 'quantumbridge-ai.net',
      website: 'https://quantumbridge-ai.net',
      industry: 'Artificial Intelligence',
      headquarters: 'Seattle, WA',
      companySize: '50-200',
      registrationNumber: null,
      description:
        'Early-stage applied AI startup posting ML engineering internships. Currently undergoing domain and entity verification.',
      verificationStatus: VerificationStatus.PENDING_VERIFICATION,
      verificationNotes: 'Awaiting corporate registration confirmation from company HR.',
    },
    {
      name: 'Vertex Supply Chain Logistics',
      slug: 'vertex-supply-chain-logistics',
      domain: 'vertexlogistics.com',
      website: 'https://vertexlogistics.com',
      industry: 'Logistics & Operations',
      headquarters: 'Chicago, IL',
      companySize: '1,000+',
      registrationNumber: 'IL-INC-771205',
      description:
        'North American freight and supply chain optimization provider offering industrial engineering and analytics internships.',
      verificationStatus: VerificationStatus.VERIFIED_EMPLOYER,
      verificationNotes: 'Established enterprise employer verified with official career domain.',
      verifiedAt: new Date('2026-07-10T11:00:00Z'),
    },
    {
      name: 'BlueHorizon Crypto Ventures',
      slug: 'bluehorizon-crypto-ventures',
      domain: 'bluehorizon-ventures.xyz',
      website: 'https://bluehorizon-ventures.xyz',
      industry: 'Web3 & Blockchain',
      headquarters: 'Remote',
      companySize: '1-20',
      registrationNumber: null,
      description:
        'Decentralized finance collective recruiting community and smart-contract interns over Telegram and Discord.',
      verificationStatus: VerificationStatus.UNVERIFIED,
      verificationNotes: null,
    },
  ];

  const employerMap = new Map<string, string>();

  for (const emp of employersData) {
    const record = await prisma.employer.upsert({
      where: { slug: emp.slug },
      update: {},
      create: {
        ...emp,
        createdById: admin.id,
      },
    });
    employerMap.set(emp.slug, record.id);
  }

  // Reviews (only seed if empty so re-running seed is idempotent)
  const existingReviews = await prisma.employerReview.count();
  if (existingReviews === 0) {
    await prisma.employerReview.createMany({
      data: [
        {
          employerId: employerMap.get('cloudscale-systems-inc')!,
          authorId: student1.id,
          roleTitle: 'Backend Engineering Intern',
          internshipType: 'PAID',
          rating: 5,
          stipendFairness: 5,
          mentorshipQuality: 5,
          transparencyRating: 5,
          title: 'Transparent interview process and real production ownership',
          pros: 'Paid \$48/hr plus housing stipend, bi-weekly 1:1s with staff engineers, and clear return-offer criteria from day one.',
          cons: 'Fast-paced onboarding during week one, though documentation is thorough.',
          wouldRecommend: true,
          moderationStatus: ReviewModerationStatus.APPROVED,
        },
        {
          employerId: employerMap.get('cloudscale-systems-inc')!,
          authorId: student2.id,
          roleTitle: 'Product Design Intern',
          internshipType: 'PAID',
          rating: 5,
          stipendFairness: 5,
          mentorshipQuality: 4,
          transparencyRating: 5,
          title: 'Respectful team culture and zero hidden expectations',
          pros: 'Every requirement matched the job description. Design critiques were constructive and hours were strictly 40/week.',
          cons: 'Remote collaboration across timezones took a couple weeks to adjust to.',
          wouldRecommend: true,
          moderationStatus: ReviewModerationStatus.APPROVED,
        },
        {
          employerId: employerMap.get('meridian-biohealth-labs')!,
          authorId: student2.id,
          roleTitle: 'Bioinformatics Data Intern',
          internshipType: 'STIPEND',
          rating: 4,
          stipendFairness: 4,
          mentorshipQuality: 5,
          transparencyRating: 5,
          title: 'Strong scientific mentorship and clear deliverables',
          pros: 'Worked directly with principal scientists on RNA-seq pipelines. Monthly stipend arrived on schedule.',
          cons: 'Compliance training took the first four days before repository access.',
          wouldRecommend: true,
          moderationStatus: ReviewModerationStatus.APPROVED,
        },
        {
          employerId: employerMap.get('vanguard-fintech-partners')!,
          authorId: student3.id,
          roleTitle: 'Security Engineering Intern',
          internshipType: 'PAID',
          rating: 5,
          stipendFairness: 5,
          mentorshipQuality: 4,
          transparencyRating: 5,
          title: 'Legitimate offer, thorough background check, great pay',
          pros: 'Official company email domain throughout hiring, clear offer letter, competitive compensation.',
          cons: 'Strict security policies mean limited external tooling.',
          wouldRecommend: true,
          moderationStatus: ReviewModerationStatus.APPROVED,
        },
        {
          employerId: employerMap.get('novaspark-digital-academy')!,
          authorId: student1.id,
          roleTitle: 'Frontend Web Intern',
          internshipType: 'UNPAID',
          rating: 2,
          stipendFairness: 1,
          mentorshipQuality: 2,
          transparencyRating: 1,
          title: 'Stipend was listed as performance-based but never clearly defined',
          pros: 'Flexible remote hours and friendly junior peers.',
          cons: 'Job post advertised \$1,000/mo stipend, then contract switched to commission-only after onboarding.',
          wouldRecommend: false,
          moderationStatus: ReviewModerationStatus.APPROVED,
        },
      ],
    });
  }

  // Scam Reports across all statuses to demonstrate strict separation
  const existingReports = await prisma.scamReport.count();
  if (existingReports === 0) {
    const r1 = await prisma.scamReport.create({
      data: {
        referenceCode: 'RPT-2026-A104F2',
        employerId: employerMap.get('apex-global-talent-solutions')!,
        reporterId: student1.id,
        scamCategory: ScamCategory.REGISTRATION_FEE_SCAM,
        status: ReportStatus.VERIFIED_INCIDENT,
        title: 'Demanded $149 mandatory "verification & LMS onboarding fee" after instant offer',
        roleOffered: 'Remote Software Engineering Intern',
        platformFound: 'LinkedIn',
        incidentDate: new Date('2026-09-12T00:00:00Z'),
        financialLossAmount: 149,
        currency: 'USD',
        description:
          'Received an offer letter 2 hours after filling out a Google Form without any live interview. HR sent a payment link demanding $149 for background verification and LMS portal access, promising reimbursement in the first stipend.',
        redFlags: [
          'Requested upfront fee',
          'No live interview',
          'Gmail/unofficial recruiter domain',
          'Pressure to pay within 24 hours',
        ],
        isAnonymousPublic: true,
        severityScore: 4,
        moderatorId: admin.id,
        moderatorNotes:
          'Verified via payment receipt PDF, email headers showing spoofed domain, and confirmed non-existent corporate registration.',
        reviewedAt: new Date('2026-09-15T16:20:00Z'),
      },
    });

    const r2 = await prisma.scamReport.create({
      data: {
        referenceCode: 'RPT-2026-B209C8',
        employerId: employerMap.get('apex-global-talent-solutions')!,
        reporterId: student2.id,
        scamCategory: ScamCategory.FAKE_RECRUITMENT,
        status: ReportStatus.VERIFIED_INCIDENT,
        title: 'WhatsApp-only interview followed by fake equipment check deposit request',
        roleOffered: 'Data Analyst Intern',
        platformFound: 'WhatsApp',
        incidentDate: new Date('2026-10-03T00:00:00Z'),
        financialLossAmount: 0,
        currency: 'USD',
        description:
          'Recruiter conducted a text-only interview on WhatsApp and asked me to deposit a mobile check image to buy a MacBook from their "authorized vendor". Recognized the advance-fee scam and stopped contact.',
        redFlags: [
          'WhatsApp/Telegram-only interview',
          'Fake equipment check',
          'Unrealistic pay rate',
        ],
        isAnonymousPublic: true,
        severityScore: 4,
        moderatorId: admin.id,
        moderatorNotes:
          'Verified screenshot logs of WhatsApp solicitation matching confirmed advance-fee check fraud pattern.',
        reviewedAt: new Date('2026-10-05T11:45:00Z'),
      },
    });

    const r3 = await prisma.scamReport.create({
      data: {
        referenceCode: 'RPT-2026-C318E1',
        employerId: employerMap.get('novaspark-digital-academy')!,
        reporterId: student3.id,
        scamCategory: ScamCategory.MISLEADING_DESCRIPTION,
        status: ReportStatus.VERIFIED_INCIDENT,
        title: 'Paid internship listing converted to unpaid client work with certificate fee',
        roleOffered: 'Full-Stack Developer Intern',
        platformFound: 'Internshala',
        incidentDate: new Date('2026-10-18T00:00:00Z'),
        financialLossAmount: 45,
        currency: 'USD',
        description:
          'Listing advertised a guaranteed monthly stipend. During onboarding, interns were assigned live client websites and told the stipend only unlocks if they purchase a $45 completion evaluation pass.',
        redFlags: [
          'Bait-and-switch compensation',
          'Requested certificate fee',
          'Unpaid billable client work',
        ],
        isAnonymousPublic: false,
        severityScore: 3,
        moderatorId: admin.id,
        moderatorNotes:
          'Verified original job posting screenshot against signed onboarding addendum requiring evaluation fee.',
        reviewedAt: new Date('2026-10-22T14:10:00Z'),
      },
    });

    // Unverified Allegation (SUBMITTED) — MUST NOT penalize QuantumBridge AI Corp's trust score
    const r4 = await prisma.scamReport.create({
      data: {
        referenceCode: 'RPT-2026-D412A9',
        employerId: employerMap.get('quantumbridge-ai-corp')!,
        reporterId: student2.id,
        scamCategory: ScamCategory.UNPAID_EXPLOITATION,
        status: ReportStatus.SUBMITTED,
        title: 'Take-home assignment resembled full production feature with no follow-up',
        roleOffered: 'ML Engineering Intern',
        platformFound: 'LinkedIn',
        incidentDate: new Date('2026-11-18T00:00:00Z'),
        financialLossAmount: 0,
        currency: 'USD',
        description:
          'Was asked to build a complete RAG ingestion pipeline over 5 days as an interview assessment. After submitting the GitHub repo, the recruiter stopped replying.',
        redFlags: ['Excessive unpaid take-home project', 'Ghosting after submission'],
        isAnonymousPublic: true,
        severityScore: 2,
      },
    });

    // Report UNDER_REVIEW — MUST NOT penalize BlueHorizon Crypto Ventures' trust score yet
    const r5 = await prisma.scamReport.create({
      data: {
        referenceCode: 'RPT-2026-E507D4',
        employerId: employerMap.get('bluehorizon-crypto-ventures')!,
        reporterId: student3.id,
        scamCategory: ScamCategory.IDENTITY_THEFT_PHISHING,
        status: ReportStatus.UNDER_REVIEW,
        title: 'Asked to connect personal crypto wallet & upload passport before interview',
        roleOffered: 'Web3 Community Intern',
        platformFound: 'Telegram',
        incidentDate: new Date('2026-11-14T00:00:00Z'),
        financialLossAmount: 0,
        currency: 'USD',
        description:
          'Before scheduling any call, an interviewer on Telegram sent a verification dApp link asking to sign a wallet transaction and upload a photo of my passport.',
        redFlags: [
          'Requested sensitive ID/passport early',
          'Suspicious wallet signature link',
          'Telegram-only recruitment',
        ],
        isAnonymousPublic: true,
        severityScore: 3,
        moderatorId: admin.id,
        moderatorNotes: 'Moderator reviewing submitted Telegram export and URL domain.',
        reviewedAt: new Date('2026-11-16T09:00:00Z'),
      },
    });

    // Rejected report on CloudScale (false/mistaken report) — MUST NOT affect CloudScale's high trust score
    const r6 = await prisma.scamReport.create({
      data: {
        referenceCode: 'RPT-2026-F602B3',
        employerId: employerMap.get('cloudscale-systems-inc')!,
        reporterId: student3.id,
        scamCategory: ScamCategory.FAKE_RECRUITMENT,
        status: ReportStatus.REJECTED,
        title: 'Suspicious email claiming to represent CloudScale (impersonation outside company)',
        roleOffered: 'Cloud Intern',
        platformFound: 'Email',
        incidentDate: new Date('2026-10-09T00:00:00Z'),
        financialLossAmount: 0,
        currency: 'USD',
        description:
          'Received an email from cloudscale-careers-hr@gmail.com asking for interview scheduling fees.',
        redFlags: ['Gmail/unofficial recruiter domain'],
        isAnonymousPublic: true,
        severityScore: 1,
        moderatorId: admin.id,
        moderatorNotes:
          'Confirmed impersonation spam not originating from verified domain cloudscalesystems.io. CloudScale security team notified.',
        rejectionReason:
          'Third-party impersonation from an unrelated Gmail address; official employer domain cloudscalesystems.io was not involved.',
        reviewedAt: new Date('2026-10-11T15:00:00Z'),
      },
    });

    await prisma.reportStatusHistory.createMany({
      data: [
        {
          reportId: r1.id,
          changedById: student1.id,
          fromStatus: null,
          toStatus: ReportStatus.SUBMITTED,
          note: 'Initial report submitted with payment receipt.',
        },
        {
          reportId: r1.id,
          changedById: admin.id,
          fromStatus: ReportStatus.SUBMITTED,
          toStatus: ReportStatus.UNDER_REVIEW,
          note: 'Assigned to Trust & Safety team for domain and receipt check.',
        },
        {
          reportId: r1.id,
          changedById: admin.id,
          fromStatus: ReportStatus.UNDER_REVIEW,
          toStatus: ReportStatus.VERIFIED_INCIDENT,
          note: 'Evidence verified. High-risk warning maintained on employer profile.',
        },
        {
          reportId: r2.id,
          changedById: student2.id,
          fromStatus: null,
          toStatus: ReportStatus.SUBMITTED,
          note: 'Initial report submitted.',
        },
        {
          reportId: r2.id,
          changedById: admin.id,
          fromStatus: ReportStatus.SUBMITTED,
          toStatus: ReportStatus.VERIFIED_INCIDENT,
          note: 'WhatsApp chat screenshots verified.',
        },
        {
          reportId: r3.id,
          changedById: student3.id,
          fromStatus: null,
          toStatus: ReportStatus.SUBMITTED,
          note: 'Initial report submitted.',
        },
        {
          reportId: r3.id,
          changedById: admin.id,
          fromStatus: ReportStatus.SUBMITTED,
          toStatus: ReportStatus.VERIFIED_INCIDENT,
          note: 'Contract addendum and job posting mismatch confirmed.',
        },
        {
          reportId: r4.id,
          changedById: student2.id,
          fromStatus: null,
          toStatus: ReportStatus.SUBMITTED,
          note: 'Report submitted as unverified allegation pending moderator review.',
        },
        {
          reportId: r5.id,
          changedById: student3.id,
          fromStatus: null,
          toStatus: ReportStatus.SUBMITTED,
          note: 'Initial report submitted.',
        },
        {
          reportId: r5.id,
          changedById: admin.id,
          fromStatus: ReportStatus.SUBMITTED,
          toStatus: ReportStatus.UNDER_REVIEW,
          note: 'Moderator investigating Telegram phishing link.',
        },
        {
          reportId: r6.id,
          changedById: student3.id,
          fromStatus: null,
          toStatus: ReportStatus.SUBMITTED,
          note: 'Initial report submitted.',
        },
        {
          reportId: r6.id,
          changedById: admin.id,
          fromStatus: ReportStatus.SUBMITTED,
          toStatus: ReportStatus.REJECTED,
          note: 'Third-party Gmail impersonation; legitimate employer was not involved.',
        },
      ],
    });

    await prisma.auditLog.createMany({
      data: [
        {
          actorId: admin.id,
          actionType: AuditActionType.REPORT_STATUS_CHANGED,
          entityType: 'SCAM_REPORT',
          entityId: r1.id,
          summary: 'Report RPT-2026-A104F2 verified as VERIFIED_INCIDENT against Apex Global Talent Solutions',
        },
        {
          actorId: admin.id,
          actionType: AuditActionType.EMPLOYER_VERIFICATION_CHANGED,
          entityType: 'EMPLOYER',
          entityId: employerMap.get('apex-global-talent-solutions')!,
          summary: 'Apex Global Talent Solutions marked HIGH_RISK_WARNING after multiple verified fee-scam incidents',
        },
        {
          actorId: admin.id,
          actionType: AuditActionType.REPORT_STATUS_CHANGED,
          entityType: 'SCAM_REPORT',
          entityId: r6.id,
          summary: 'Report RPT-2026-F602B3 rejected (third-party impersonation not involving CloudScale Systems Inc.)',
        },
      ],
    });
  }

  // Recalculate transparent trust scores for all seeded employers
  const allEmployers = await prisma.employer.findMany({ select: { id: true, name: true } });
  for (const emp of allEmployers) {
    const updated = await recalculateEmployerTrust(emp.id);
    console.log(`  -> ${emp.name}: Trust Score = ${updated.trustScore}`);
  }

  console.log('Database seeding completed successfully.');
}

main()
  .catch((e) => {
    console.error('Seed error:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
