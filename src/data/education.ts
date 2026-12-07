export interface EducationEntry {
  id: string;
  institution: string;
  location: string;
  qualification: string;
  period: string;
  /** Printed large on the tear-off stub. */
  score: string;
  /** Mono caption above the score on the stub. */
  scoreLabel: string;
  /** Caption for the descriptor printed beside the score. */
  stubLabel: string;
  /** Value printed under the descriptor. */
  stubValue: string;
  /** Fields or subjects the course focuses on. */
  interests: string[];
}

export const EDUCATION: EducationEntry[] = [
  {
    id: 'aiht',
    institution: 'Anand Institute of Higher Technology',
    location: 'Chennai, Tamil Nadu',
    qualification: 'B.E. Computer Science & Engineering',
    period: '2023 — 2027',
    score: '8.12',
    scoreLabel: 'CGPA',
    stubLabel: 'Degree',
    stubValue: 'Undergraduate',
    interests: ['Web Development', 'Software Engineering', 'UI/UX', 'Problem Solving'],
  },
  {
    id: 'stmarys',
    institution: 'St. Mary’s Matriculation HSS',
    location: 'Chennai, Tamil Nadu',
    qualification: 'Higher Secondary (XII)',
    period: '2023',
    score: '76%',
    scoreLabel: 'Score',
    stubLabel: 'School',
    stubValue: 'Higher Secondary',
    interests: ['Computer Science', 'Mathematics', 'Physics', 'Chemistry'],
  },
];
