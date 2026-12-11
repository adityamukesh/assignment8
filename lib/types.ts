export type Language = "English" | "Hinglish" | "Hindi";

export type Question = { text: string; purpose: string };

export type Study = {
  id: string;
  title: string;
  goal: string;
  audience: string;
  language: Language;
  questions: Question[];
  status: "draft" | "open" | "closed";
  max_interviews: number;
  report_public: boolean;
  is_sample: boolean;
  created_at: Date;
};

export type Interview = {
  id: string;
  study_id: string;
  name: string;
  status: "active" | "done";
  question_index: number;
  follow_ups_used: number;
  started_at: Date;
  finished_at: Date | null;
};

export type Message = {
  id: number;
  interview_id: string;
  role: "ai" | "person";
  kind: "question" | "follow_up" | "closing" | "answer" | "skip";
  question_index: number;
  content: string;
  reason: string;
};

// A quote that the code has found, word for word, in a real answer.
export type Quote = { text: string; messageId: number; person: number };

export type Theme = {
  title: string;
  explanation: string;
  quotes: Quote[];
  people: number; // how many different people the quotes come from
};

export type Report = {
  summary: string;
  themes: Theme[];
  nextSteps: string[];
  newThemesPerInterview: number[];
  quotesChecked: number;
  quotesRemoved: number;
  interviewCount: number;
};
