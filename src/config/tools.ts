export interface Tool {
  name: string;
  path: string;
  tagline: string;
  cardDescription: string;
  ogImage: string;
}

export const TOOLS: Tool[] = [
  {
    name: 'Easy Grader',
    path: '/easy-grader/',
    tagline: 'Turn wrong answers into a percentage and letter grade.',
    cardDescription:
      'For teachers marking a paper: enter the question total and the number missed.',
    ogImage: '/og/easy-grader.png',
  },
  {
    name: 'Final Exam Calculator',
    path: '/final-exam-calculator/',
    tagline: 'Find the final exam score that reaches your target.',
    cardDescription:
      'For students working backward from the overall grade they want.',
    ogImage: '/og/final-exam-calculator.png',
  },
  {
    name: 'Semester Grade Calculator',
    path: '/semester-grade-calculator/',
    tagline: 'Combine terms, midterms, and finals into one semester total.',
    cardDescription:
      'For quarter, 9-week, or 18-week schedules with several grading periods.',
    ogImage: '/og/semester-grade-calculator.png',
  },
  {
    name: 'Weighted Grade Calculator',
    path: '/weighted-grade-calculator/',
    tagline: 'Turn homework, quiz, and exam averages into a course grade.',
    cardDescription:
      'For classes where each category carries a different share of the grade.',
    ogImage: '/og/weighted-grade-calculator.png',
  },
  {
    name: 'Final Grade Calculator',
    path: '/final-grade-calculator/',
    tagline: 'See your course result from a current grade and a final estimate.',
    cardDescription:
      'For a quick forward check once you have a final exam score in mind.',
    ogImage: '/og/final-grade-calculator.png',
  },
];

export function toolByPath(path: string): Tool {
  const tool = TOOLS.find((item) => item.path === path);
  if (!tool) {
    throw new Error(`Unknown tool path: ${path}`);
  }
  return tool;
}
