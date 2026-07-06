export type ListeningLevel = "B1" | "B2" | "C1";
export type ListeningSourceType = "OFFICIAL_DOCS" | "ARTICLE" | "BOOK" | "EXAM_PASSAGE";

export type ListeningPlayItem = {
  id: string;
  title: string;
  level: ListeningLevel;
  sourceType: ListeningSourceType;
  turnCount: number;
  wordCount: number;
};

export type ListeningTurn = {
  index: number;
  speaker: string | null;
  englishLine: string;
  koreanLine: string | null;
};

export type ListeningPlayDetail = {
  id: string;
  title: string;
  level: ListeningLevel;
  koreanTranslation: string | null;
  turns: ListeningTurn[];
};
