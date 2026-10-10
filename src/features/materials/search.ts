export type MaterialContentStatus = "pending" | "processing" | "ready" | "failed" | "unsupported";

export type MaterialChunk = {
  chunkIndex: number;
  content: string;
  pageNumber: number | null;
  sectionTitle: string | null;
};

export type MaterialChunkInput = {
  text: string;
  pageNumber?: number | null;
  sectionTitle?: string | null;
};

export type MaterialSearchMatch = {
  content: string;
  page_number: number | null;
  section_title: string | null;
};

export type MaterialSearchItem = {
  id: string;
  title: string;
  description: string;
  file_type: "pdf" | "colab" | "youtube" | "other";
  academic_year: number | null;
  category_id: string;
  file_url: string;
  score: number;
  matches: MaterialSearchMatch[];
  summary?: string;
};

export type MaterialSearchResults = { total: number; items: MaterialSearchItem[] };
export type MaterialSearchProvider = "fake" | "databricks";

const defaultChunkSize = 1200;

function normalizeText(value: string): string {
  return value.replace(/\r\n?/g, "\n").replace(/[ \t]+\n/g, "\n").trim();
}

export function splitMaterialText(input: MaterialChunkInput, chunkSize = defaultChunkSize): MaterialChunk[] {
  const text = normalizeText(input.text);
  if (!text) return [];
  if (!Number.isSafeInteger(chunkSize) || chunkSize < 200 || chunkSize > 12000) {
    throw new RangeError("chunkSize must be an integer between 200 and 12000");
  }

  const paragraphs = text.split(/\n{2,}/u).map((paragraph) => paragraph.trim()).filter(Boolean);
  const chunks: MaterialChunk[] = [];
  let current = "";

  const push = () => {
    if (!current) return;
    chunks.push({
      chunkIndex: chunks.length,
      content: current,
      pageNumber: input.pageNumber ?? null,
      sectionTitle: input.sectionTitle ?? null,
    });
    current = "";
  };

  for (const paragraph of paragraphs) {
    if (paragraph.length > chunkSize) {
      push();
      for (let offset = 0; offset < paragraph.length; offset += chunkSize) {
        chunks.push({
          chunkIndex: chunks.length,
          content: paragraph.slice(offset, offset + chunkSize).trim(),
          pageNumber: input.pageNumber ?? null,
          sectionTitle: input.sectionTitle ?? null,
        });
      }
      continue;
    }
    const candidate = current ? `${current}\n\n${paragraph}` : paragraph;
    if (candidate.length > chunkSize) {
      push();
      current = paragraph;
    } else {
      current = candidate;
    }
  }
  push();
  return chunks;
}
