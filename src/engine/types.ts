/** Words on the screen. `own` marks our sentences: everything else is quoted from the court. */
export type Words = { en: string; es?: string; own?: true };
export type FormId = "petition" | "cover" | "summons" | "injunction" | "health" | "creditors";
export type SourceId = FormId | "howFill" | "howFile" | "privateAddress" | "privateHow" | "deferral" | "terms";
export type Quote = { words: Words; from: SourceId };
export type Option = { id: string; words: Words };
export type Field = { id: string; words: Words; kind: "text" | "date" | "money" | "number" | "long"; max?: number };

export type Row = { what: string; who: "" | "a" | "b" | "both"; value: string; year?: string; model?: string; vin?: string; lien?: string; legal?: string };
export type Answer = { unknown: true } | { picks: string[] } | { fields: Record<string, string> } | { rows: Row[] };
export type Answers = Record<string, Answer | undefined>;

export type Question = {
  id: string;
  part: string;
  form: FormId;
  /** Where the words come from, when it is not the form itself. */
  from?: SourceId;
  /** The words the customer reads first. "…" marks where words are left out or come from another place on the form. */
  ask: Words;
  /** The court's own lines for this question, shown beside it. */
  help: Quote[];
  /** Asked only when this is true. */
  when?: (a: Answers) => boolean;
} & (
  | { kind: "one"; options: Option[] }
  /** Any number of the boxes, or an answer that says none of them. */
  | { kind: "many"; options: Option[]; none: Option }
  | { kind: "fields"; fields: Field[] }
  /** Things on the form's own lines. `lines` is how many the form has. */
  | { kind: "list"; lines: number; list: "plain" | "debt" | "land" | "car" }
);

/** One mark on one form, and the question it came from. */
export type Mark = { slot: string; value: true | string; q: string };
/** A box or a writing space: the name inside the PDF, then page, left, bottom, width and height in points. */
export type Place = [name: string, page: number, x: number, y: number, w: number, h: number];
export type Edition = { form: FormId; number: string; date: string; sha256: string; practice?: true; pages: [w: number, h: number][]; slots: Record<string, Place>; empty: Record<string, Place> };

export type Finding = {
  id: string;
  /** open: a question with no answer. form: the court's paper says something that is not met. read: two answers to read together. office: something the office does. */
  kind: "open" | "form" | "read" | "office";
  /** What is so. Never what to choose. */
  says: string;
  quote?: Quote;
  q: string[];
  form?: FormId;
};
