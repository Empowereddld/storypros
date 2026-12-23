import { supabase } from "@/integrations/supabase/client";

export type FamilyAnswers = {
  age: number;
  country: string;
  diagnoses: string[];
  sources: string[];
  other: string;
};

// Keep this request separate from profile writes. Explicitly construct the
// payload so future fields on the onboarding form cannot enter the report.
export async function submitFamilyAnswers(receipt: string, answers: FamilyAnswers) {
  const { data, error } = await supabase
    .rpc("submit_storypros_family_answers_with_age", {
      p_age: answers.age,
      p_receipt: receipt,
      p_country: answers.country,
      p_diagnoses: answers.diagnoses,
      p_sources: answers.sources,
      p_other: answers.sources.includes("Other") ? answers.other.trim() : "",
    })
    .abortSignal(AbortSignal.timeout(15000));
  return !error && data === true;
}

export type FamilyReportStatus = {
  lastCheck: string;
  volumes: { volume: number; rows: number }[];
};

export async function getFamilyReportStatus() {
  const { data, error } = await supabase.rpc("storypros_family_workbook", {});
  if (error) throw new Error("Report unavailable");
  return data as FamilyReportStatus | null;
}

// Download only on an explicit click. No report data in app caches or URLs.
export async function downloadFamilyReport(volume: number) {
  const { data, error } = await supabase.rpc("storypros_family_workbook", { p_volume: volume });
  if (
    error ||
    !data ||
    typeof data !== "object" ||
    !("file" in data) ||
    typeof data.file !== "string"
  ) {
    throw new Error("Download unavailable");
  }
  const bytes = Uint8Array.from(atob(data.file), (character) => character.charCodeAt(0));
  const file = new Blob([bytes], {
    type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  });
  const link = document.createElement("a");
  link.href = URL.createObjectURL(file);
  link.download = "Story-Pros-Family-Responses" + (volume > 1 ? "-" + volume : "") + ".xlsx";
  document.body.append(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(link.href), 30000);
}
