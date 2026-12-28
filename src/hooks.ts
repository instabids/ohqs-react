/**
 * Headless React 18/19 hooks for Open Home Quote Standard (OHQS v1) bilingual forms
 * and 36 pure-math residential trade geometry/sizing calculators.
 *
 * Zero runtime dependencies, zero telemetry, zero invented prices.
 * Maintained openly by InstaBids Labs, Inc. (MIT License).
 */

import { useCallback, useMemo, useState } from "react";
import {
  getCalculator,
  listCalculators,
  type CalculatorEntry,
  type CalculatorSummary,
} from "./calculators.js";
import {
  buildOhqsExport,
  getOhqsForm,
  listOhqsForms,
  resolveVisibleQuestions,
  type OhqsExportPayload,
  type OhqsForm,
  type OhqsFormSummary,
  type OhqsLang,
  type OhqsQuestion,
} from "./ohqs.js";

export interface UseOhqsFormOptions {
  lang?: OhqsLang;
  initialAnswers?: Record<string, string>;
}

export interface UseOhqsFormReturn {
  catalog: OhqsFormSummary[];
  packId: string;
  setPackId: (nextPackId: string) => void;
  form: OhqsForm;
  lang: OhqsLang;
  setLang: (nextLang: OhqsLang) => void;
  answers: Record<string, string>;
  setAnswer: (questionId: string, value: string) => void;
  resetAnswers: () => void;
  visibleQuestions: OhqsQuestion[];
  answeredCount: number;
  exportPayload: OhqsExportPayload;
  downloadJson: () => OhqsExportPayload;
}

export function useOhqsForm(
  initialPackId = "roof.replacement",
  options: UseOhqsFormOptions = {}
): UseOhqsFormReturn {
  const catalog = useMemo(() => listOhqsForms(), []);
  const [packId, setPackIdState] = useState<string>(() => {
    try {
      getOhqsForm(initialPackId);
      return initialPackId;
    } catch {
      return catalog[0]?.pack_id ?? "roof.replacement";
    }
  });
  const [lang, setLang] = useState<OhqsLang>(options.lang === "es" ? "es" : "en");
  const [answers, setAnswers] = useState<Record<string, string>>(
    () => ({ ...(options.initialAnswers ?? {}) })
  );

  const form = useMemo(() => getOhqsForm(packId), [packId]);
  const visibleQuestions = useMemo(
    () => resolveVisibleQuestions(form, answers),
    [form, answers]
  );
  const exportPayload = useMemo(
    () => buildOhqsExport(form, answers, lang),
    [form, answers, lang]
  );
  const answeredCount = useMemo(
    () => Object.keys(exportPayload.answers).length,
    [exportPayload]
  );

  const setPackId = useCallback((nextPackId: string) => {
    getOhqsForm(nextPackId);
    setPackIdState(nextPackId);
    setAnswers({});
  }, []);

  const setAnswer = useCallback((questionId: string, value: string) => {
    setAnswers((prev) => ({ ...prev, [questionId]: value }));
  }, []);

  const resetAnswers = useCallback(() => {
    setAnswers({});
  }, []);

  const downloadJson = useCallback(() => {
    if (typeof window !== "undefined" && typeof document !== "undefined") {
      const blob = new Blob([JSON.stringify(exportPayload, null, 2)], {
        type: "application/json",
      });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `${exportPayload.pack_id}-scope.json`;
      a.click();
      URL.revokeObjectURL(url);
    }
    return exportPayload;
  }, [exportPayload]);

  return {
    catalog,
    packId,
    setPackId,
    form,
    lang,
    setLang,
    answers,
    setAnswer,
    resetAnswers,
    visibleQuestions,
    answeredCount,
    exportPayload,
    downloadJson,
  };
}

export interface UseHomeCalculatorReturn {
  catalog: CalculatorSummary[];
  slug: string;
  setSlug: (nextSlug: string) => void;
  entry: CalculatorEntry;
  input: Record<string, number | string>;
  setField: (key: string, value: number | string) => void;
  resetInput: () => void;
  result: Record<string, unknown> | null;
  error: string | null;
}

function buildDefaults(entry: CalculatorEntry): Record<string, number | string> {
  const defaults: Record<string, number | string> = {};
  for (const field of entry.fields) {
    defaults[field.key] = field.defaultValue;
  }
  return defaults;
}

export function useHomeCalculator(
  initialSlug = "concrete",
  initialInput?: Record<string, number | string>
): UseHomeCalculatorReturn {
  const catalog = useMemo(() => listCalculators(), []);
  const [slug, setSlugState] = useState<string>(() => {
    try {
      getCalculator(initialSlug);
      return initialSlug;
    } catch {
      return "concrete";
    }
  });

  const entry = useMemo(() => getCalculator(slug), [slug]);
  const [input, setInput] = useState<Record<string, number | string>>(() => ({
    ...buildDefaults(getCalculator(slug)),
    ...(initialInput ?? {}),
  }));

  const setSlug = useCallback((nextSlug: string) => {
    const nextEntry = getCalculator(nextSlug);
    setSlugState(nextSlug);
    setInput(buildDefaults(nextEntry));
  }, []);

  const setField = useCallback((key: string, value: number | string) => {
    setInput((prev) => ({ ...prev, [key]: value }));
  }, []);

  const resetInput = useCallback(() => {
    setInput(buildDefaults(entry));
  }, [entry]);

  const { result, error } = useMemo(() => {
    try {
      return { result: entry.fn(input), error: null };
    } catch (err) {
      return {
        result: null,
        error: err instanceof Error ? err.message : String(err),
      };
    }
  }, [entry, input]);

  return {
    catalog,
    slug,
    setSlug,
    entry,
    input,
    setField,
    resetInput,
    result,
    error,
  };
}
