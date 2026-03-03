export interface Option {
  letter: 'A' | 'B' | 'C' | 'D' | 'E' | 'F';
  text: string;
  explanation: string;
  isCorrect: boolean;
}

export interface Question {
  id: number;
  question: string;
  options: Option[];
}

export interface QuestionResult {
  questionId: number;
  selectedOption: string | null;
  isCorrect: boolean;
  timeSpent: number;
}

export interface ExamQuestion {
  id: number;
  question: string;
  options: {
    letter: string;
    text: string;
    explanation: string;
    isCorrect: boolean;
  }[];
}

export interface ExamResult {
  id: string;
  date: string;
  dateString: string;
  timeString: string;
  mode: 'practice' | 'test';
  questions: QuestionResult[];
  examQuestions: ExamQuestion[];
  totalQuestions: number;
  totalTime: number;
  score: number;
  passed: boolean;
  examTitle: string;
}

export interface ExamState {
  questions: Question[];
  currentQuestionIndex: number;
  answers: Map<number, string>;
  startTime: Date | null;
  timeLimit: number;
  mode: 'practice' | 'test';
  isComplete: boolean;
  questionStartTime: Date | null;
}
