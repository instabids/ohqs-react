/**
 * Offline Open Home Quote Standard (OHQS v1) bilingual form utilities.
 *
 * Code: MIT License | Bundled OHQS v1 question wording: CC BY 4.0.
 * Maintained openly by InstaBids Labs, Inc.
 */

import { OHQS_FORMS } from "./forms-data.js";

export type OhqsLang = "en" | "es";

export interface BilingualText {
  en: string;
  es: string;
}

export interface OhqsChoiceOption {
  en: string;
  es: string;
}

export interface OhqsAnswerSpec {
  type: "choice" | "text" | "number" | string;
  unsure_ok?: boolean;
  options?: readonly OhqsChoiceOption[];
}

export interface OhqsCondition {
  question: string;
  any_of: readonly string[];
}

export interface OhqsQuestion {
  id: string;
  order: number;
  priority?: string;
  label: BilingualText;
  ask: BilingualText;
  answer: OhqsAnswerSpec;
  when?: OhqsCondition;
}

export interface OhqsForm {
  schema_version: string;
  pack_id: string;
  pack_version: number;
  license?: string;
  job_mode: string;
  reviewed_on: string;
  trade: {
    public_slug: string;
    [key: string]: unknown;
  };
  questions: readonly OhqsQuestion[];
}

export interface OhqsFormSummary {
  pack_id: string;
  pack_version: number;
  job_mode: string;
  reviewed_on: string;
  trade: {
    public_slug: string;
  };
  question_count: number;
}

export interface OhqsExportPayload {
  schema_version: string;
  pack_id: string;
  pack_version: number;
  job_mode: string;
  lang: OhqsLang;
  answers: Record<string, string>;
}

export const NOT_SURE: Readonly<BilingualText> = {
  en: "Not sure",
  es: "No estoy seguro",
};

const FORM_MAP = new Map<string, OhqsForm>(
  OHQS_FORMS.map((form) => [form.pack_id, form])
);

export function listOhqsForms(): OhqsFormSummary[] {
  return OHQS_FORMS.map((f) => ({
    pack_id: f.pack_id,
    pack_version: f.pack_version,
    job_mode: f.job_mode,
    reviewed_on: f.reviewed_on,
    trade: { public_slug: f.trade.public_slug },
    question_count: f.questions.length,
  }));
}

export function getOhqsForm(packId: string): OhqsForm {
  const form = FORM_MAP.get(packId);
  if (!form) {
    throw new RangeError(`Unknown OHQS pack_id: ${packId}`);
  }
  return form;
}

export function tokenizeAnswer(value: string): string {
  return " " + String(value).toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim() + " ";
}

export function resolveVisibleQuestions(
  form: OhqsForm,
  answers: Readonly<Record<string, string>> = {}
): OhqsQuestion[] {
  const seen = new Map<string, OhqsQuestion>();
  return form.questions.filter((q) => {
    if (q.when) {
      const parent = seen.get(q.when.question);
      const raw = Object.prototype.hasOwnProperty.call(answers, q.when.question)
        ? answers[q.when.question]
        : undefined;
      if (!parent || typeof raw !== "string" || !raw.trim()) {
        return false;
      }
      const opt = (parent.answer.options ?? []).find(
        (o) => o.en === raw || o.es === raw
      );
      const text = tokenizeAnswer(opt ? opt.en : raw);
      if (!q.when.any_of.some((phrase) => text.includes(tokenizeAnswer(phrase)))) {
        return false;
      }
    }
    seen.set(q.id, q);
    return true;
  });
}

export function buildOhqsExport(
  form: OhqsForm,
  answers: Readonly<Record<string, string>> = {},
  lang: OhqsLang = "en"
): OhqsExportPayload {
  const visible = resolveVisibleQuestions(form, answers);
  const pruned: Record<string, string> = {};
  for (const q of visible) {
    const val = answers[q.id];
    if (typeof val === "string" && val.trim()) {
      pruned[q.id] = val.trim();
    }
  }
  return {
    schema_version: form.schema_version || "1.0",
    pack_id: form.pack_id,
    pack_version: form.pack_version,
    job_mode: form.job_mode,
    lang: lang === "es" ? "es" : "en",
    answers: pruned,
  };
}
