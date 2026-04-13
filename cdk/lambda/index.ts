import { APIGatewayProxyEvent, APIGatewayProxyResult } from 'aws-lambda';
import { BedrockRuntimeClient, InvokeModelCommand } from '@aws-sdk/client-bedrock-runtime';
import { DynamoDBClient } from '@aws-sdk/client-dynamodb';
import { DynamoDBDocumentClient, UpdateCommand } from '@aws-sdk/lib-dynamodb';

const bedrockClient = new BedrockRuntimeClient({ region: 'us-east-1' });
const dynamoClient = DynamoDBDocumentClient.from(new DynamoDBClient({}));

const USAGE_TABLE = process.env.USAGE_TABLE_NAME!;
const FREE_LIMIT = parseInt(process.env.FREE_LIMIT ?? '10'); // ログイン必須のため上限を緩和

const CORS_HEADERS = {
  'Access-Control-Allow-Origin': process.env.ALLOWED_ORIGIN ?? 'http://localhost:5173',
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

// ── ユーザーID取得（Cognito Authorizer経由） ──
function getUserId(event: APIGatewayProxyEvent): string {
  return event.requestContext?.authorizer?.claims?.sub ?? 'unknown';
}

// ── 利用回数チェック＆インクリメント ──────────
async function checkAndIncrementUsage(userId: string): Promise<{ allowed: boolean; count: number; remaining: number }> {
  const today = new Date().toISOString().split('T')[0];
  const pk = `user#${userId}#${today}`;

  // 翌日0時のUnixタイムスタンプ（TTL）
  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate() + 1);
  tomorrow.setHours(0, 0, 0, 0);
  const ttl = Math.floor(tomorrow.getTime() / 1000);

  // アトミックにカウントアップ
  const result = await dynamoClient.send(new UpdateCommand({
    TableName: USAGE_TABLE,
    Key: { pk },
    UpdateExpression: 'SET #count = if_not_exists(#count, :zero) + :one, #ttl = :ttl',
    ExpressionAttributeNames: { '#count': 'count', '#ttl': 'ttl' },
    ExpressionAttributeValues: { ':zero': 0, ':one': 1, ':ttl': ttl },
    ReturnValues: 'ALL_NEW',
  }));

  const count = result.Attributes?.count ?? 1;
  const allowed = count <= FREE_LIMIT;
  const remaining = Math.max(0, FREE_LIMIT - count);

  return { allowed, count, remaining };
}

// ── Bedrock呼び出し ───────────────────────────
async function callClaude(prompt: string): Promise<string> {
  const command = new InvokeModelCommand({
    modelId: 'anthropic.claude-3-haiku-20240307-v1:0',
    contentType: 'application/json',
    accept: 'application/json',
    body: JSON.stringify({
      anthropic_version: 'bedrock-2023-05-31',
      max_tokens: 2048,
      messages: [{ role: 'user', content: prompt }],
    }),
  });

  const result = await bedrockClient.send(command);
  const body = JSON.parse(new TextDecoder().decode(result.body));
  return body.content[0].text;
}

// ── 入力サニタイズ ────────────────────────────
// 制御文字・プロンプト区切りに使われやすい記号を除去し、長さを制限する
function sanitize(value: unknown, maxLength: number): string {
  if (typeof value !== 'string') return '';
  return value
    .replace(/[\x00-\x1F\x7F]/g, '') // 制御文字除去
    .replace(/[`<>]/g, '')            // プロンプト構造を壊しやすい文字を除去
    .trim()
    .slice(0, maxLength);
}

function sanitizeArray(arr: unknown, maxItems: number, maxLength: number): string[] {
  if (!Array.isArray(arr)) return [];
  return arr.slice(0, maxItems).map((v) => sanitize(v, maxLength)).filter(Boolean);
}

// ── プロンプト定義 ────────────────────────────
function buildGeneratePrompt(input: any): string {
  const query    = sanitize(input.query, 100) || 'おまかせ';
  const styles   = sanitizeArray(input.dietStyles, 5, 20).join('、') || 'なし';
  const servings = Math.min(Math.max(parseInt(input.servings) || 1, 1), 10);
  const minutes  = Math.min(Math.max(parseInt(input.maxMinutes) || 30, 5), 180);
  const calorie  = sanitize(input.calorieRange, 20) || 'under600';
  const excludes = sanitizeArray(input.excludeIngredients, 10, 20).join('、') || 'なし';

  return `あなたはプロの料理家AIです。以下の条件でレシピを1つ考えてください。

条件：
- リクエスト：${query}
- 食事スタイル：${styles}
- 人数：${servings}人前
- 調理時間：${minutes}分以内
- カロリー：${calorie}
- 除外食材：${excludes}

以下のJSON形式のみで回答してください。説明文は不要です。

{
  "id": "recipe-001",
  "name": "レシピ名",
  "emoji": "絵文字1つ",
  "description": "一言説明（40文字以内）",
  "servings": ${servings},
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
}`;
}

function buildAdjustPrompt(recipe: any, type: string): string {
  const typeMap: Record<string, string> = {
    simpler: 'もっと簡単に',
    healthier: 'もっとヘルシーに',
    heartier: 'もっとがっつりに',
    faster: '時短バージョンに',
  };
  const safeType = typeMap[sanitize(type, 20)] ?? 'アレンジ';
  return `以下のレシピを「${safeType}」アレンジしてください。
同じJSON形式で回答してください。説明文は不要です。

元のレシピ：
${JSON.stringify(recipe, null, 2)}`;
}

function buildAdjustIngredientsPrompt(recipe: any): string {
  return `以下のレシピの食材リストが変更されました。
手順と栄養情報を最小限の変更で更新してください。
レシピの全体的なコンセプトは維持してください。
同じJSON形式で回答してください。説明文は不要です。

変更後のレシピ：
${JSON.stringify(recipe, null, 2)}`;
}

function buildAdjustStepPrompt(step: any, type: string): string {
  const description = sanitize(step.description, 500);
  if (type === 'detail') {
    return `以下の料理手順をより詳しく説明してください。初心者でもわかるように具体的に。200文字以内で。\n\n手順：${description}`;
  }
  return `以下の料理手順をより簡単にしてください。時短・代替方法を提案。200文字以内で。\n\n手順：${description}`;
}

function buildSuggestIngredientsPrompt(ingredientName: string): string {
  const name = sanitize(ingredientName, 50);
  return `「${name}」の代替食材を3つ提案してください。JSONの配列形式のみで回答してください。例：["代替1", "代替2", "代替3"]`;
}


function buildWeeklyGeneratePrompt(atePlans: any[], preferences: string[]): string {
  const safePreferences = sanitizeArray(preferences, 5, 30);
  const ateText = atePlans
    .slice(0, 7)
    .filter(p => p.ate && Object.values(p.ate).some(v => v))
    .map(p => `${sanitize(p.day, 5)}曜日: ${sanitize(p.ate?.dinner, 50) || '不明'}`)
    .join('\n') || 'なし';

  return `あなたはプロの栄養士AIです。以下の条件で今日から7日間の夜ご飯を考えてください。

過去に食べた夜ご飯：
${ateText}

こだわり条件：${safePreferences.length > 0 ? safePreferences.join('、') : 'なし'}

以下のJSON形式のみで回答してください。説明文は不要です。

{
  "plans": [
    {
      "dayIndex": 0,
      "dinner": { "id": "w-0-d", "name": "料理名" }
    }
  ]
}

dayIndexは0〜6（0=今日、1=明日…6=6日後）の7日分を必ず生成してください。
過去に食べたものと重複しないようにしてください。
バランスの良い献立を心がけてください。`;
}

// ── ルーティング ──────────────────────────────
export async function handler(event: APIGatewayProxyEvent): Promise<APIGatewayProxyResult> {
  try {
    const path = event.path;
    const body = event.body ? JSON.parse(event.body) : {};
    const userId = getUserId(event);

    if (path.endsWith('/generate')) {
      const usage = await checkAndIncrementUsage(userId);
      if (!usage.allowed) {
        return response(429, {
          error: 'LIMIT_EXCEEDED',
          message: '本日の利用回数上限に達しました。明日またご利用ください。',
          remaining: 0,
        });
      }
      const prompt = buildGeneratePrompt(body.input);
      const text = await callClaude(prompt);
      const clean = text.replace(/```json|```/g, '').trim();
      const recipe = JSON.parse(clean);
      return response(200, { ...recipe, remaining: usage.remaining });
    }

    if (path.endsWith('/weekly-generate')) {
      const usage = await checkAndIncrementUsage(userId);
      if (!usage.allowed) {
        return response(429, {
          error: 'LIMIT_EXCEEDED',
          message: '本日の利用回数上限に達しました。明日またご利用ください。',
          remaining: 0,
        });
      }
      const prompt = buildWeeklyGeneratePrompt(body.atePlans ?? [], body.preferences ?? []);
      const text = await callClaude(prompt);
      const clean = text.replace(/```json|```/g, '').trim();
      const result = JSON.parse(clean);
      return response(200, result);
    }

    if (path.endsWith('/adjust')) {
      const prompt = buildAdjustPrompt(body.recipe, body.type);
      const text = await callClaude(prompt);
      const clean = text.replace(/```json|```/g, '').trim();
      return response(200, JSON.parse(clean));
    }

    if (path.endsWith('/adjust-ingredients')) {
      const prompt = buildAdjustIngredientsPrompt(body.recipe);
      const text = await callClaude(prompt);
      const clean = text.replace(/```json|```/g, '').trim();
      return response(200, JSON.parse(clean));
    }

    if (path.endsWith('/adjust-step')) {
      const prompt = buildAdjustStepPrompt(body.step, body.type);
      const text = await callClaude(prompt);
      return response(200, { content: text.trim() });
    }

    if (path.endsWith('/suggest-ingredients')) {
      const prompt = buildSuggestIngredientsPrompt(body.ingredientName);
      const text = await callClaude(prompt);
      const clean = text.replace(/```json|```/g, '').trim();
      return response(200, { suggestions: JSON.parse(clean) });
    }

    return response(404, { error: 'Not found' });

  } catch (e) {
    console.error(e);
    return response(500, { error: String(e) });
  }
}