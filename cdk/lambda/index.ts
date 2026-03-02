import { APIGatewayProxyEvent, APIGatewayProxyResult } from 'aws-lambda';
import { SecretsManagerClient, GetSecretValueCommand } from '@aws-sdk/client-secrets-manager';

const secretsClient = new SecretsManagerClient({ region: process.env.AWS_REGION });

async function getGeminiApiKey(): Promise<string> {
  const command = new GetSecretValueCommand({
    SecretId: process.env.GEMINI_SECRET_ARN!,
  });
  const response = await secretsClient.send(command);
  const secret = JSON.parse(response.SecretString!);
  return secret.apiKey;
}

const CORS_HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'Content-Type',
  'Content-Type': 'application/json',
};

function response(statusCode: number, body: unknown): APIGatewayProxyResult {
  return {
    statusCode,
    headers: CORS_HEADERS,
    body: JSON.stringify(body),
  };
}

// ── Gemini API呼び出し ────────────────────────
async function callGemini(apiKey: string, prompt: string): Promise<string> {
  const res = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash-lite:generateContent?key=${apiKey}`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }],
        generationConfig: {
          temperature: 0.7,
          maxOutputTokens: 2048,
        },
      }),
    }
  );

  if (!res.ok) throw new Error(`Gemini API error: ${res.status}`);
  const data = await res.json() as { candidates: { content: { parts: { text: string }[] } }[] };
  return data.candidates[0].content.parts[0].text;
}

// ── プロンプト定義 ────────────────────────────
function buildGeneratePrompt(input: any): string {
  return `
あなたはプロの料理家AIです。以下の条件でレシピを1つ考えてください。

条件：
- リクエスト：${input.query || 'おまかせ'}
- 食事スタイル：${input.dietStyles?.join('、') || 'なし'}
- 人数：${input.servings}人前
- 調理時間：${input.maxMinutes}分以内
- カロリー：${input.calorieRange}
- 除外食材：${input.excludeIngredients?.join('、') || 'なし'}

以下のJSON形式のみで回答してください。説明文は不要です。

{
  "id": "recipe-001",
  "name": "レシピ名",
  "emoji": "絵文字1つ",
  "description": "一言説明（40文字以内）",
  "servings": ${input.servings},
  "totalMinutes": 調理時間（数値）,
  "difficulty": "easy" または "medium" または "hard",
  "dietStyles": ["スタイル"],
  "costLevel": 1または2または3,
  "ingredients": [
    { "id": "i1", "name": "食材名", "amount": "分量", "ratio": 0.0〜1.0, "optional": false }
  ],
  "steps": [
    { "id": "s1", "number": 1, "title": "手順タイトル", "durationMinutes": 分数, "description": "手順の説明", "tips": "コツ（任意）" }
  ],
  "nutrition": {
    "calories": 数値, "calorieMax": 800,
    "protein": 数値, "proteinMax": 50,
    "carbs": 数値, "carbsMax": 60,
    "fat": 数値, "fatMax": 50
  },
  "aiComment": "AIからのひとこと（80文字以内）",
  "createdAt": "${new Date().toISOString()}"
}
`;
}

function buildAdjustPrompt(recipe: any, type: string): string {
  const typeMap: Record<string, string> = {
    simpler: 'もっと簡単に',
    healthier: 'もっとヘルシーに',
    heartier: 'もっとがっつりに',
    faster: '時短バージョンに',
  };
  return `
以下のレシピを「${typeMap[type] || type}」アレンジしてください。
同じJSON形式で回答してください。説明文は不要です。

元のレシピ：
${JSON.stringify(recipe, null, 2)}
`;
}

function buildAdjustIngredientsPrompt(recipe: any): string {
  return `
以下のレシピの食材リストが変更されました。
手順と栄養情報を最小限の変更で更新してください。
レシピの全体的なコンセプトは維持してください。
同じJSON形式で回答してください。説明文は不要です。

変更後のレシピ：
${JSON.stringify(recipe, null, 2)}
`;
}

function buildAdjustStepPrompt(step: any, type: string): string {
  if (type === 'detail') {
    return `以下の料理手順をより詳しく説明してください。初心者でもわかるように具体的に。200文字以内で。\n\n手順：${step.description}`;
  }
  return `以下の料理手順をより簡単にしてください。時短・代替方法を提案。200文字以内で。\n\n手順：${step.description}`;
}

function buildSuggestIngredientsPrompt(ingredientName: string): string {
  return `「${ingredientName}」の代替食材を3つ提案してください。JSONの配列形式のみで回答してください。例：["代替1", "代替2", "代替3"]`;
}

// ── ルーティング ──────────────────────────────
export async function handler(event: APIGatewayProxyEvent): Promise<APIGatewayProxyResult> {
  try {
    const path = event.path;
    const body = event.body ? JSON.parse(event.body) : {};
    const apiKey = await getGeminiApiKey();

    // /recipe/generate
    if (path.endsWith('/generate')) {
      const prompt = buildGeneratePrompt(body.input);
      const text = await callGemini(apiKey, prompt);
      const clean = text.replace(/```json|```/g, '').trim();
      const recipe = JSON.parse(clean);
      return response(200, recipe);
    }

    // /recipe/adjust
    if (path.endsWith('/adjust')) {
      const prompt = buildAdjustPrompt(body.recipe, body.type);
      const text = await callGemini(apiKey, prompt);
      const clean = text.replace(/```json|```/g, '').trim();
      const recipe = JSON.parse(clean);
      return response(200, recipe);
    }

    // /recipe/adjust-ingredients
    if (path.endsWith('/adjust-ingredients')) {
      const prompt = buildAdjustIngredientsPrompt(body.recipe);
      const text = await callGemini(apiKey, prompt);
      const clean = text.replace(/```json|```/g, '').trim();
      const recipe = JSON.parse(clean);
      return response(200, recipe);
    }

    // /recipe/adjust-step
    if (path.endsWith('/adjust-step')) {
      const prompt = buildAdjustStepPrompt(body.step, body.type);
      const text = await callGemini(apiKey, prompt);
      return response(200, { content: text.trim() });
    }

    // /recipe/suggest-ingredients
    if (path.endsWith('/suggest-ingredients')) {
      const prompt = buildSuggestIngredientsPrompt(body.ingredientName);
      const text = await callGemini(apiKey, prompt);
      const clean = text.replace(/```json|```/g, '').trim();
      const suggestions = JSON.parse(clean);
      return response(200, { suggestions });
    }

    return response(404, { error: 'Not found' });

  } catch (e) {
    console.error(e);
    return response(500, { error: String(e) });
  }
}