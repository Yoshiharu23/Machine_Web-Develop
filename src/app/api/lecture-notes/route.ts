import { currentMember } from "@/lib/auth/member";

export const runtime = "nodejs";

const MAX_FILE_SIZE = 25 * 1024 * 1024;
const AUDIO_EXTENSIONS = /\.(mp3|m4a|wav|mp4|mpeg|mpga|webm|ogg)$/i;
const PREFERRED_MODELS = ["models/gemini-2.5-flash", "models/gemini-2.0-flash", "models/gemini-1.5-flash"];
const RETRYABLE_STATUSES = [429, 500, 503, 504];

type GeminiPart = {
  text?: string;
  inline_data?: { mime_type: string; data: string };
};

type GeminiModel = {
  name?: string;
  supportedGenerationMethods?: string[];
};

function errorResponse(message: string, status: number) {
  return Response.json({ error: message }, { status });
}

function getText(response: { candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }> }) {
  return response.candidates?.[0]?.content?.parts?.map((part) => part.text ?? "").join("").trim() ?? "";
}

function getErrorDetail(response: Response) {
  return response.clone().json()
    .then((body: unknown) => {
      const message = (body as { error?: { message?: unknown } } | null)?.error?.message;
      return typeof message === "string" ? message.replace(/\s+/g, " ").trim() : "";
    })
    .catch(() => "");
}

function isSupportedModel(model: GeminiModel) {
  const name = model.name?.toLowerCase() ?? "";
  return Boolean(model.name)
    && model.supportedGenerationMethods?.includes("generateContent")
    && /flash/.test(name)
    && !/(tts|image-generation|embedding|aqa|robotics|computer-use)/.test(name);
}

function orderModels(models: GeminiModel[]) {
  const available = models.filter(isSupportedModel).map((model) => model.name as string);
  return [
    ...PREFERRED_MODELS.filter((name) => available.includes(name)),
    ...available.filter((name) => !PREFERRED_MODELS.includes(name)),
  ];
}

function shouldTryNextModel(status: number, detail: string) {
  return status === 404 || RETRYABLE_STATUSES.includes(status)
    || (status === 400 && /modality|audio|input/i.test(detail));
}

async function generateWithModel(apiKey: string, modelName: string, parts: GeminiPart[]) {
  return fetch(`https://generativelanguage.googleapis.com/v1beta/${modelName}:generateContent?key=${encodeURIComponent(apiKey)}`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({
      contents: [{ role: "user", parts }],
      generationConfig: { temperature: 0.2 },
    }),
    signal: AbortSignal.timeout(120_000),
  });
}

async function callGemini(apiKey: string, parts: GeminiPart[]) {
  const modelsResponse = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models?key=${encodeURIComponent(apiKey)}`,
    { signal: AbortSignal.timeout(15_000) },
  );
  if (!modelsResponse.ok) {
    if (modelsResponse.status === 401 || modelsResponse.status === 403) throw new Error("Gemini APIキーが無効か、APIの利用権限がありません。Google AI Studioでキーを確認してください。");
    throw new Error("Geminiの利用可能なモデルを取得できませんでした。");
  }
  const models = await modelsResponse.json() as { models?: GeminiModel[] };
  const modelNames = orderModels(models.models ?? []);
  if (!modelNames.length) throw new Error("Gemini APIキーで利用できる生成モデルがありません。Google AI Studioで利用可能なモデルを確認してください。");

  let response: Response | undefined;
  let responseDetail = "";
  for (const modelName of modelNames) {
    for (let attempt = 0; attempt < 2; attempt += 1) {
      const candidate = await generateWithModel(apiKey, modelName, parts);
      response = candidate;
      if (candidate.ok) break;
      responseDetail = await getErrorDetail(candidate);
      if (!shouldTryNextModel(candidate.status, responseDetail)) break;
      if (attempt === 0 && RETRYABLE_STATUSES.includes(candidate.status)) await new Promise((resolve) => setTimeout(resolve, 1_500));
      else break;
    }
    if (response?.ok) break;
    if (response && !shouldTryNextModel(response.status, responseDetail)) break;
  }
  if (!response) throw new Error("Geminiモデルへの接続に失敗しました。");
  if (!response.ok) {
    if (response.status === 400) throw new Error(`Gemini APIのリクエストが拒否されました${responseDetail ? `: ${responseDetail}` : "。ファイル形式とAPIキーを確認してください。"}`);
    if (response.status === 401 || response.status === 403) throw new Error("Gemini APIキーが無効か、APIの利用権限がありません。Google AI Studioでキーを確認してください。");
    if (response.status === 404) throw new Error("Gemini APIキーで利用できるモデルを呼び出せませんでした。Google AI Studioで別のAPIキーを作成してください。");
    if (response.status === 429) throw new Error("Gemini APIの利用上限に達しました。しばらくしてから再試行してください。");
    if ([500, 503, 504].includes(response.status)) throw new Error("Gemini APIが混雑しています。1〜2分ほど待ってから再試行してください。");
    throw new Error(`Gemini APIへの接続に失敗しました（HTTP ${response.status}${responseDetail ? `: ${responseDetail}` : ""}）。`);
  }
  const result = await response.json() as { candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }> };
  const text = getText(result);
  if (!text) throw new Error("Geminiから有効な応答を取得できませんでした。");
  return text;
}

async function filePart(file: File) {
  const data = Buffer.from(await file.arrayBuffer()).toString("base64");
  const extension = file.name.toLowerCase().split(".").pop();
  const mimeType = file.type || ({
    pdf: "application/pdf",
    mp3: "audio/mpeg",
    m4a: "audio/mp4",
    wav: "audio/wav",
    mp4: "audio/mp4",
    webm: "audio/webm",
    ogg: "audio/ogg",
  }[extension ?? ""] ?? "application/octet-stream");
  return { inline_data: { mime_type: mimeType, data } };
}

export async function POST(request: Request) {
  const member = await currentMember();
  if (!member.ok) return errorResponse("会員ログインが必要です。", member.status);

  try {
    const form = await request.formData();
    const operation = form.get("operation");
    const apiKey = form.get("apiKey");
    if (typeof apiKey !== "string" || apiKey.trim().length < 20) return errorResponse("Gemini APIキーを入力してください。", 400);

    if (operation === "transcribe") {
      const audio = form.get("audio");
      if (!(audio instanceof File) || audio.size === 0) return errorResponse("音声ファイルを選択してください。", 400);
      if (audio.size > MAX_FILE_SIZE) return errorResponse("音声ファイルは25MB以下にしてください。", 400);
      if (!audio.type.startsWith("audio/") && !AUDIO_EXTENSIONS.test(audio.name)) return errorResponse("対応していない音声形式です。", 400);
      const text = await callGemini(apiKey.trim(), [
        await filePart(audio),
        { text: "この講義音声を日本語で正確に文字起こししてください。話者の発言だけを、段落を分けて出力してください。要約や説明は加えないでください。" },
      ]);
      return Response.json({ text });
    }

    if (operation === "generate") {
      const pdf = form.get("pdf");
      const transcript = form.get("transcript");
      if (!(pdf instanceof File) || pdf.size === 0 || pdf.type !== "application/pdf") return errorResponse("PDF形式の講義レジュメを選択してください。", 400);
      if (pdf.size > MAX_FILE_SIZE) return errorResponse("PDFは25MB以下にしてください。", 400);
      if (typeof transcript !== "string" || !transcript.trim()) return errorResponse("文字起こしテキストを入力してください。", 400);
      const text = await callGemini(apiKey.trim(), [
        await filePart(pdf),
        {
          text: `あなたは大学講義のノート作成者です。添付した講義レジュメを構成の基準にし、以下の文字起こしに含まれる教授の説明を対応する項目へ整理して、読みやすい日本語の講義ノートを作成してください。

文字起こし:
${transcript}

作成ルール:
- レジュメの目次・トピックの順序と関係を維持し、各トピックを日本語の見出しにする。原文の英語が重要な用語は「日本語（英語）」の形で残す。
- 文字起こしが英語など日本語以外の場合は、意味を正確に日本語へ翻訳してから整理する。専門用語・重要な原文は「日本語（英語）」の形で併記する。原文の文法上の誤りは意味を変えない範囲で補正する。
- 文字起こしにある定義、具体例、補足、背景、理由、注意点は、内容を省略せず対応するトピックへ移す。文字起こしに書かれている内容を「講義で明示なし」としてはいけない。
- レジュメと文字起こしの情報を混同せず、文字起こしに基づく口頭解説は「講義での補足」として自然に整理する。
- 教授が「重要」「ポイント」「注意」「試験」「レポート」などとして強調した内容は、該当トピックにも反映し、最後に「重要ポイント」「試験・レポート対策」として再整理する。
- 具体例には、何を選択し、何を諦め、その価値が何であるかを明示する。単なる言い換えや箇条書きの重複は避ける。
- レジュメまたは文字起こしのどちらにも根拠がない内容は推測で追加しない。ある項目について根拠がない場合に限り「講義で明示なし」と記載する。
- 出力はMarkdownだけにし、前置き、結論の挨拶、コードフェンス、出典一覧は付けない。本文は日本語で統一する。
- 以下の形式を基本とする:
  # 講義テーマ
  ## 1. トピック名
  - レジュメの要点：
  - 講義での補足：
  - 具体例：
  ## 重要ポイント
  ## 試験・レポート対策`,
        },
      ]);
      return Response.json({ text });
    }

    return errorResponse("不正な操作です。", 400);
  } catch (error) {
    if (error instanceof Error && error.name === "TimeoutError") return errorResponse("Gemini APIの処理がタイムアウトしました。", 504);
    return errorResponse(error instanceof Error ? error.message : "処理に失敗しました。", 500);
  }
}
