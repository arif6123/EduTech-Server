require("dotenv/config");
const {
  McqOption,
  McqType,
  PrismaClient,
  QuestionSource,
  Role,
} = require("@prisma/client");

const prisma = new PrismaClient();

function addMonthsAndDays(baseDate, months, days = 0, durationWindowHours = 2) {
  const start = new Date(baseDate);
  start.setMonth(start.getMonth() + months);
  start.setDate(start.getDate() + days);
  start.setMinutes(0, 0, 0);

  const end = new Date(start.getTime() + durationWindowHours * 60 * 60 * 1000);
  return { startTime: start, endTime: end };
}

function buildScheduledExams(now) {
  const chemWindow = addMonthsAndDays(now, 2, 0, 2);
  const mathWindow = addMonthsAndDays(now, 2, 2, 2);
  const bioWindow = addMonthsAndDays(now, 2, 4, 2);

  return [
    {
      title: "Class 9 Physics: Reflection of Light & Motion (Anytime Exam)",
      classLevel: 9,
      subject: "Physics",
      startTime: null,
      endTime: null,
      durationMinutes: 15,
      isPublished: true,
      questions: [
        {
          chapter: "Reflection of Light",
          question: "According to the laws of reflection, the angle of incidence is always equal to the:",
          optionA: "Angle of refraction",
          optionB: "Angle of reflection",
          optionC: "Critical angle",
          optionD: "Angle of deviation",
          correctOption: McqOption.B,
          explanation: "The second law of reflection states that the angle of incidence equals the angle of reflection.",
        },
        {
          chapter: "Reflection of Light",
          question: "What type of image is formed by a plane mirror?",
          optionA: "Real and inverted",
          optionB: "Real and erect",
          optionC: "Virtual and erect",
          optionD: "Virtual and magnified",
          correctOption: McqOption.C,
          explanation: "A plane mirror always forms a virtual, erect, laterally inverted image of the same size as the object.",
        },
        {
          chapter: "Reflection of Light",
          question: "The relationship between focal length (f) and radius of curvature (r) of a spherical mirror is:",
          optionA: "f = 2r",
          optionB: "f = r / 2",
          optionC: "f = r",
          optionD: "f = r / 4",
          correctOption: McqOption.B,
          explanation: "For spherical mirrors with a small aperture, the focal length is half the radius of curvature (f = r / 2).",
        },
        {
          chapter: "Reflection of Light",
          question: "Which mirror is commonly used as a rear-view mirror in vehicles?",
          optionA: "Plane mirror",
          optionB: "Concave mirror",
          optionC: "Convex mirror",
          optionD: "Parabolic mirror",
          correctOption: McqOption.C,
          explanation: "A convex mirror always forms an erect, diminished image and provides a wider field of view.",
        },
        {
          chapter: "Reflection of Light",
          question: "Where should an object be placed in front of a concave mirror to get a real, inverted image of the same size?",
          optionA: "At the focus",
          optionB: "Between pole and focus",
          optionC: "At the center of curvature",
          optionD: "Beyond the center of curvature",
          correctOption: McqOption.C,
          explanation: "When an object is placed at the center of curvature (C), a concave mirror forms a real, inverted image of the same size at C.",
        },
        {
          chapter: "Motion",
          question: "What is the SI unit of acceleration?",
          optionA: "m/s",
          optionB: "m/s^2",
          optionC: "m^2/s",
          optionD: "km/h",
          correctOption: McqOption.B,
          explanation: "Acceleration is the rate of change of velocity per unit time, so its SI unit is meters per second squared (m/s^2).",
        },
        {
          chapter: "Motion",
          question: "Which of the following is a vector quantity?",
          optionA: "Distance",
          optionB: "Speed",
          optionC: "Displacement",
          optionD: "Time",
          correctOption: McqOption.C,
          explanation: "Displacement has both magnitude and direction, making it a vector quantity.",
        },
        {
          chapter: "Motion",
          question: "If a car starts from rest and accelerates uniformly at 2 m/s^2 for 5 seconds, what is its final velocity?",
          optionA: "5 m/s",
          optionB: "7 m/s",
          optionC: "10 m/s",
          optionD: "25 m/s",
          correctOption: McqOption.C,
          explanation: "Using v = u + at = 0 + (2)(5) = 10 m/s.",
        },
        {
          chapter: "Motion",
          question: "The area under a velocity-time graph represents:",
          optionA: "Acceleration",
          optionB: "Displacement",
          optionC: "Force",
          optionD: "Momentum",
          correctOption: McqOption.B,
          explanation: "The area enclosed by the velocity-time graph and the time axis gives the displacement of the object.",
        },
        {
          chapter: "Motion",
          question: "An object moving with uniform velocity has an acceleration of:",
          optionA: "9.8 m/s^2",
          optionB: "1 m/s^2",
          optionC: "0 m/s^2",
          optionD: "Constant positive value",
          correctOption: McqOption.C,
          explanation: "Uniform velocity means there is no change in velocity, so acceleration is zero.",
        },
      ],
    },
    {
      title: "Class 10 Chemistry: Periodic Table & Chemical Bonding Scheduled Exam",
      classLevel: 10,
      subject: "Chemistry",
      startTime: chemWindow.startTime,
      endTime: chemWindow.endTime,
      durationMinutes: 20,
      isPublished: true,
      questions: [
        {
          chapter: "Periodic Table",
          question: "How many groups are there in the modern periodic table?",
          optionA: "7",
          optionB: "8",
          optionC: "16",
          optionD: "18",
          correctOption: McqOption.D,
          explanation: "The modern periodic table consists of 18 vertical groups and 7 horizontal periods.",
        },
        {
          chapter: "Periodic Table",
          question: "Elements in Group 18 of the periodic table are known as:",
          optionA: "Alkali metals",
          optionB: "Halogens",
          optionC: "Noble gases",
          optionD: "Transition metals",
          correctOption: McqOption.C,
          explanation: "Group 18 elements (He, Ne, Ar, Kr, Xe, Rn) are inert or noble gases.",
        },
        {
          chapter: "Periodic Table",
          question: "Which element has the highest electronegativity in the periodic table?",
          optionA: "Oxygen",
          optionB: "Chlorine",
          optionC: "Fluorine",
          optionD: "Nitrogen",
          correctOption: McqOption.C,
          explanation: "Fluorine is the most electronegative element with a Pauling electronegativity of 3.98.",
        },
        {
          chapter: "Periodic Table",
          question: "As you move from left to right across a period, atomic radius generally:",
          optionA: "Increases",
          optionB: "Decreases",
          optionC: "Remains constant",
          optionD: "First increases then decreases",
          correctOption: McqOption.B,
          explanation: "Increasing nuclear charge pulls valence electrons closer to the nucleus across a period, decreasing atomic radius.",
        },
        {
          chapter: "Periodic Table",
          question: "The atomic number of Carbon is:",
          optionA: "4",
          optionB: "6",
          optionC: "8",
          optionD: "12",
          correctOption: McqOption.B,
          explanation: "Carbon has 6 protons in its nucleus, so its atomic number is 6.",
        },
        {
          chapter: "Chemical Bonding",
          question: "What type of chemical bond is formed in Sodium Chloride (NaCl)?",
          optionA: "Covalent bond",
          optionB: "Ionic bond",
          optionC: "Metallic bond",
          optionD: "Hydrogen bond",
          correctOption: McqOption.B,
          explanation: "Sodium transfers one electron to chlorine, forming Na+ and Cl- ions held together by an ionic bond.",
        },
        {
          chapter: "Chemical Bonding",
          question: "A covalent bond is formed by the:",
          optionA: "Complete transfer of electrons",
          optionB: "Sharing of electron pairs between atoms",
          optionC: "Attraction between free electrons and metal ions",
          optionD: "Transfer of protons",
          correctOption: McqOption.B,
          explanation: "Covalent bonds occur when non-metal atoms share valence electron pairs to achieve stability.",
        },
        {
          chapter: "Chemical Bonding",
          question: "How many covalent bonds are present in a nitrogen molecule (N2)?",
          optionA: "1",
          optionB: "2",
          optionC: "3",
          optionD: "4",
          correctOption: McqOption.C,
          explanation: "Two nitrogen atoms share three pairs of electrons, forming a triple covalent bond.",
        },
        {
          chapter: "Chemical Bonding",
          question: "Which of the following compounds is generally soluble in water and conducts electricity in molten state?",
          optionA: "Methane (CH4)",
          optionB: "Potassium Chloride (KCl)",
          optionC: "Carbon Dioxide (CO2)",
          optionD: "Benzene (C6H6)",
          correctOption: McqOption.B,
          explanation: "KCl is an ionic compound; ionic compounds dissolve in polar solvents like water and conduct electricity when molten or aqueous.",
        },
        {
          chapter: "Chemical Bonding",
          question: "What is the valency of Oxygen in a water molecule (H2O)?",
          optionA: "1",
          optionB: "2",
          optionC: "3",
          optionD: "6",
          correctOption: McqOption.B,
          explanation: "Oxygen forms two single covalent bonds with two hydrogen atoms, so its valency is 2.",
        },
      ],
    },
    {
      title: "Class 10 Mathematics: Trigonometry & Quadratic Equations Scheduled Exam",
      classLevel: 10,
      subject: "Mathematics",
      startTime: mathWindow.startTime,
      endTime: mathWindow.endTime,
      durationMinutes: 25,
      isPublished: true,
      questions: [
        {
          chapter: "Trigonometry",
          question: "What is the value of sin(30 degrees)?",
          optionA: "0",
          optionB: "1/2",
          optionC: "sqrt(3)/2",
          optionD: "1",
          correctOption: McqOption.B,
          explanation: "The exact trigonometric value of sin(30 degrees) is 1/2.",
        },
        {
          chapter: "Trigonometry",
          question: "For any angle theta, sin^2(theta) + cos^2(theta) equals:",
          optionA: "0",
          optionB: "1",
          optionC: "2",
          optionD: "tan(theta)",
          correctOption: McqOption.B,
          explanation: "sin^2(theta) + cos^2(theta) = 1 is the fundamental Pythagorean trigonometric identity.",
        },
        {
          chapter: "Trigonometry",
          question: "What is the value of tan(45 degrees)?",
          optionA: "0",
          optionB: "1/sqrt(3)",
          optionC: "1",
          optionD: "sqrt(3)",
          correctOption: McqOption.C,
          explanation: "Since sin(45 degrees) = cos(45 degrees), tan(45 degrees) = 1.",
        },
        {
          chapter: "Trigonometry",
          question: "If sin(theta) = 3/5 and theta is an acute angle, what is cos(theta)?",
          optionA: "4/5",
          optionB: "3/4",
          optionC: "5/4",
          optionD: "2/5",
          correctOption: McqOption.A,
          explanation: "Using cos(theta) = sqrt(1 - (3/5)^2) = sqrt(16/25) = 4/5.",
        },
        {
          chapter: "Trigonometry",
          question: "Which identity is equal to sec^2(theta) - tan^2(theta)?",
          optionA: "-1",
          optionB: "0",
          optionC: "1",
          optionD: "cos^2(theta)",
          correctOption: McqOption.C,
          explanation: "From 1 + tan^2(theta) = sec^2(theta), rearranging gives sec^2(theta) - tan^2(theta) = 1.",
        },
        {
          chapter: "Quadratic Equations",
          question: "What are the roots of the quadratic equation x^2 - 5x + 6 = 0?",
          optionA: "x = 1, 6",
          optionB: "x = 2, 3",
          optionC: "x = -2, -3",
          optionD: "x = -1, 6",
          correctOption: McqOption.B,
          explanation: "Factoring gives (x - 2)(x - 3) = 0, so x = 2 or x = 3.",
        },
        {
          chapter: "Quadratic Equations",
          question: "The discriminant of a quadratic equation ax^2 + bx + c = 0 is:",
          optionA: "b^2 + 4ac",
          optionB: "b^2 - 4ac",
          optionC: "4ac - b^2",
          optionD: "b - 4ac",
          correctOption: McqOption.B,
          explanation: "The discriminant D is defined as b^2 - 4ac.",
        },
        {
          chapter: "Quadratic Equations",
          question: "If the discriminant of a quadratic equation is zero, the roots are:",
          optionA: "Complex and distinct",
          optionB: "Real and distinct",
          optionC: "Real and equal",
          optionD: "Imaginary",
          correctOption: McqOption.C,
          explanation: "When b^2 - 4ac = 0, the quadratic equation has two real and equal roots.",
        },
        {
          chapter: "Quadratic Equations",
          question: "What is the sum of the roots of 2x^2 - 8x + 6 = 0?",
          optionA: "2",
          optionB: "3",
          optionC: "4",
          optionD: "8",
          correctOption: McqOption.C,
          explanation: "The sum of the roots is -b/a = -(-8)/2 = 4.",
        },
        {
          chapter: "Quadratic Equations",
          question: "What is the product of the roots of x^2 + 7x + 12 = 0?",
          optionA: "-12",
          optionB: "-7",
          optionC: "7",
          optionD: "12",
          correctOption: McqOption.D,
          explanation: "The product of the roots is c/a = 12/1 = 12.",
        },
      ],
    },
    {
      title: "Class 9 Biology: Cell Structure & Photosynthesis Scheduled Exam",
      classLevel: 9,
      subject: "Biology",
      startTime: bioWindow.startTime,
      endTime: bioWindow.endTime,
      durationMinutes: 15,
      isPublished: true,
      questions: [
        {
          chapter: "Cell Structure",
          question: "Which organelle is known as the powerhouse of the cell?",
          optionA: "Ribosome",
          optionB: "Mitochondria",
          optionC: "Golgi apparatus",
          optionD: "Lysosome",
          correctOption: McqOption.B,
          explanation: "Mitochondria generate most of the cell's supply of ATP through cellular respiration.",
        },
        {
          chapter: "Cell Structure",
          question: "Which structure is present in plant cells but absent in animal cells?",
          optionA: "Cell membrane",
          optionB: "Nucleus",
          optionC: "Cell wall",
          optionD: "Cytoplasm",
          correctOption: McqOption.C,
          explanation: "Plant cells have a rigid cellulose cell wall outside the cell membrane, which animal cells lack.",
        },
        {
          chapter: "Cell Structure",
          question: "Which organelle is primarily responsible for protein synthesis?",
          optionA: "Ribosome",
          optionB: "Vacuole",
          optionC: "Centrosome",
          optionD: "Peroxisome",
          correctOption: McqOption.A,
          explanation: "Ribosomes translate mRNA into polypeptide chains to synthesize proteins.",
        },
        {
          chapter: "Cell Structure",
          question: "Who first discovered and named the cell in 1665?",
          optionA: "Charles Darwin",
          optionB: "Robert Hooke",
          optionC: "Gregor Mendel",
          optionD: "Louis Pasteur",
          correctOption: McqOption.B,
          explanation: "Robert Hooke observed cork slices under a microscope in 1665 and coined the term 'cell'.",
        },
        {
          chapter: "Cell Structure",
          question: "The genetic material (DNA) in a eukaryotic cell is mainly located inside the:",
          optionA: "Nucleus",
          optionB: "Lysosome",
          optionC: "Golgi body",
          optionD: "Cell wall",
          correctOption: McqOption.A,
          explanation: "In eukaryotes, chromosomes containing DNA are enclosed within the nuclear membrane.",
        },
        {
          chapter: "Photosynthesis",
          question: "Which pigment is essential for absorbing light energy during photosynthesis?",
          optionA: "Hemoglobin",
          optionB: "Chlorophyll",
          optionC: "Melanin",
          optionD: "Keratin",
          correctOption: McqOption.B,
          explanation: "Chlorophyll inside chloroplasts absorbs light energy to drive photosynthesis.",
        },
        {
          chapter: "Photosynthesis",
          question: "Which gas is released as a byproduct of photosynthesis?",
          optionA: "Carbon dioxide",
          optionB: "Nitrogen",
          optionC: "Oxygen",
          optionD: "Methane",
          correctOption: McqOption.C,
          explanation: "Plants split water molecules during the light-dependent reactions and release oxygen gas (O2).",
        },
        {
          chapter: "Photosynthesis",
          question: "Through which tiny pores on leaves do plants mainly take in carbon dioxide?",
          optionA: "Lenticels",
          optionB: "Stomata",
          optionC: "Xylem",
          optionD: "Phloem",
          correctOption: McqOption.B,
          explanation: "Stomata are microscopic pores on leaf surfaces that regulate gas exchange.",
        },
        {
          chapter: "Photosynthesis",
          question: "Where do the light-dependent reactions of photosynthesis take place?",
          optionA: "Stroma",
          optionB: "Thylakoid membrane",
          optionC: "Cytoplasm",
          optionD: "Mitochondrial matrix",
          correctOption: McqOption.B,
          explanation: "Light-dependent reactions occur in the thylakoid membranes (grana) of chloroplasts.",
        },
        {
          chapter: "Photosynthesis",
          question: "What is the main carbohydrate product synthesized during photosynthesis?",
          optionA: "Glucose",
          optionB: "Amino acid",
          optionC: "Fatty acid",
          optionD: "Urea",
          correctOption: McqOption.A,
          explanation: "Photosynthesis converts CO2 and H2O into glucose (C6H12O6) and oxygen using light energy.",
        },
      ],
    },
  ];
}

async function resolveAdminUser() {
  if (process.env.ADMIN_EMAIL) {
    const envAdmin = await prisma.user.findUnique({
      where: { email: process.env.ADMIN_EMAIL },
      select: { id: true, email: true, role: true },
    });
    if (envAdmin && envAdmin.role === Role.ADMIN) {
      return envAdmin;
    }
  }

  const anyAdmin = await prisma.user.findFirst({
    where: { role: Role.ADMIN },
    select: { id: true, email: true, role: true },
    orderBy: { createdAt: "asc" },
  });

  if (!anyAdmin) {
    throw new Error(
      "No ADMIN user found in the database. Please create/seed an admin user first (e.g., node prisma/seedUsers.js)."
    );
  }

  return anyAdmin;
}

async function main() {
  const admin = await resolveAdminUser();
  const now = new Date();
  const exams = buildScheduledExams(now);

  const summary = [];

  for (const exam of exams) {
    const existing = await prisma.mcqSet.findFirst({
      where: {
        title: exam.title,
        type: McqType.SCHEDULED,
      },
      select: {
        id: true,
        title: true,
        startTime: true,
        endTime: true,
        durationMinutes: true,
        _count: { select: { questions: true } },
      },
    });

    if (existing) {
      summary.push({
        status: "SKIPPED (exists)",
        id: existing.id,
        title: existing.title,
        timeline: existing.startTime ? existing.startTime.toISOString() : "ANYTIME",
        questions: existing._count.questions,
      });
      continue;
    }

    const created = await prisma.$transaction(async (tx) => {
      const mcqSet = await tx.mcqSet.create({
        data: {
          title: exam.title,
          type: McqType.SCHEDULED,
          createdBy: admin.id,
          classLevel: exam.classLevel,
          subject: exam.subject,
          startTime: exam.startTime,
          endTime: exam.endTime,
          durationMinutes: exam.durationMinutes,
          isPublished: exam.isPublished,
        },
      });

      const createdQuestions = await tx.questionBank.createManyAndReturn({
        data: exam.questions.map((q) => ({
          question: q.question,
          optionA: q.optionA,
          optionB: q.optionB,
          optionC: q.optionC,
          optionD: q.optionD,
          correctOption: q.correctOption,
          explanation: q.explanation,
          classLevel: exam.classLevel,
          subject: exam.subject,
          chapter: q.chapter,
          source: QuestionSource.ADMIN,
        })),
        select: { id: true },
      });

      await tx.setQuestion.createMany({
        data: createdQuestions.map((q, index) => ({
          setId: mcqSet.id,
          questionId: q.id,
          questionOrder: index + 1,
        })),
      });

      return { mcqSet, questionCount: createdQuestions.length };
    });

    summary.push({
      status: "CREATED",
      id: created.mcqSet.id,
      title: created.mcqSet.title,
      timeline: created.mcqSet.startTime
        ? `${created.mcqSet.startTime.toISOString()} -> ${created.mcqSet.endTime.toISOString()}`
        : "ANYTIME",
      questions: created.questionCount,
    });
  }

  console.log(`Scheduled exams seed complete (createdBy: ${admin.email}).`);
  console.table(summary);
}

main()
  .catch((error) => {
    console.error("Failed to seed scheduled exams:", error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
