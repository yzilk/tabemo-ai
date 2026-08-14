import { APIGatewayProxyEvent, APIGatewayProxyResult } from 'aws-lambda';
import { BedrockRuntimeClient, InvokeModelCommand } from '@aws-sdk/client-bedrock-runtime';
import { DynamoDBClient } from '@aws-sdk/client-dynamodb';
import { DynamoDBDocumentClient, UpdateCommand, QueryCommand, PutCommand, GetCommand, DeleteCommand } from '@aws-sdk/lib-dynamodb';
import { randomUUID } from 'crypto';

const bedrockClient = new BedrockRuntimeClient({ region: 'us-east-1' });
const dynamoClient = DynamoDBDocumentClient.from(new DynamoDBClient({}));

const USAGE_TABLE = process.env.USAGE_TABLE_NAME!;
const FREE_LIMIT = parseInt(process.env.FREE_LIMIT ?? '10'); // ログイン必須のため上限を緩和
const FAVORITES_TABLE = process.env.FAVORITES_TABLE_NAME!;
const FREE_FAVORITES_LIMIT = parseInt(process.env.FREE_FAVORITES_LIMIT ?? '7');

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
// クロスリージョン推論プロファイル（Haiku 4.5 はオンデマンドのモデルID直接指定が不可）
const MODEL_ID = 'us.anthropic.claude-haiku-4-5-20251001-v1:0';

async function callClaude(prompt: string, maxTokens: number): Promise<string> {
  const command = new InvokeModelCommand({
    modelId: MODEL_ID,
    contentType: 'application/json',
    accept: 'application/json',
    body: JSON.stringify({
      anthropic_version: 'bedrock-2023-05-31',
      max_tokens: maxTokens,
      messages: [{ role: 'user', content: prompt }],
    }),
  });

  const result = await bedrockClient.send(command);
  const body = JSON.parse(new TextDecoder().decode(result.body));
  return body.content[0].text;
}

// クライアント送信の生JSONはいかなる形式でも受け付け、sanitize系関数で検証する
type RawInput = Record<string, unknown>;

// ── 入力サニタイズ ────────────────────────────
// 制御文字・プロンプト区切りに使われやすい記号を除去し、長さを制限する
function sanitize(value: unknown, maxLength: number): string {
  if (typeof value !== 'string') return '';
  return value
    // eslint-disable-next-line no-control-regex -- 制御文字を意図的に除去するための正規表現
    .replace(/[\x00-\x1F\x7F]/g, '')
    .replace(/[`<>]/g, '')            // プロンプト構造を壊しやすい文字を除去
    .trim()
    .slice(0, maxLength);
}

function sanitizeArray(arr: unknown, maxItems: number, maxLength: number): string[] {
  if (!Array.isArray(arr)) return [];
  return arr.slice(0, maxItems).map((v) => sanitize(v, maxLength)).filter(Boolean);
}

function clampInt(value: unknown, min: number, max: number, fallback: number): number {
  const n = parseInt(String(value));
  if (isNaN(n)) return fallback;
  return Math.min(Math.max(n, min), max);
}

// プロンプトのJSON例（"id": "recipe-001"）をモデルがそのまま複製することがあるため、
// レシピを返す直前に必ずサーバー側で一意なIDを採番し直す
function withFreshId<T extends Record<string, unknown>>(recipe: T): T {
  return { ...recipe, id: `recipe-${Date.now()}-${randomUUID().slice(0, 8)}` };
}

// クライアント送信のrecipeをホワイトリスト方式で再構築してからプロンプトに注入する
// （未知フィールド・過大な文字列によるプロンプトインジェクション/トークン浪費を防ぐ）
function sanitizeRecipe(recipe: RawInput): Record<string, unknown> {
  if (!recipe || typeof recipe !== 'object') return {};
  const ingredients = (Array.isArray(recipe.ingredients) ? recipe.ingredients : [])
    .slice(0, 30)
    .map((i) => ({
      name: sanitize(i?.name, 50),
      amount: sanitize(i?.amount, 30),
      optional: Boolean(i?.optional),
    }))
    .filter((i) => i.name);
  const steps = (Array.isArray(recipe.steps) ? recipe.steps : [])
    .slice(0, 30)
    .map((s, idx: number) => ({
      number: clampInt(s?.number, 1, 99, idx + 1),
      title: sanitize(s?.title, 100),
      description: sanitize(s?.description, 500),
      durationMinutes: clampInt(s?.durationMinutes, 0, 999, 0),
    }))
    .filter((s) => s.title || s.description);
  const nutritionSrc = recipe.nutrition && typeof recipe.nutrition === 'object'
    ? recipe.nutrition as Record<string, unknown>
    : undefined;
  const nutrition = nutritionSrc
    ? {
        calories: clampInt(nutritionSrc.calories, 0, 9999, 0),
        protein: clampInt(nutritionSrc.protein, 0, 999, 0),
        carbs: clampInt(nutritionSrc.carbs, 0, 999, 0),
        fat: clampInt(nutritionSrc.fat, 0, 999, 0),
      }
    : undefined;
  const difficulty = typeof recipe.difficulty === 'string' && ['easy', 'medium', 'hard'].includes(recipe.difficulty)
    ? recipe.difficulty
    : 'medium';
  return {
    name: sanitize(recipe.name, 100),
    description: sanitize(recipe.description, 200),
    servings: clampInt(recipe.servings, 1, 10, 2),
    totalMinutes: clampInt(recipe.totalMinutes, 5, 999, 30),
    difficulty,
    dietStyles: sanitizeArray(recipe.dietStyles, 5, 20),
    ingredients,
    steps,
    ...(nutrition ? { nutrition } : {}),
  };
}

// ── お気に入り保存用サニタイズ ────────────────
// sanitizeRecipe（プロンプト注入対策の要約版）と異なり、フロントに戻す必要がある
// id/emoji/aiComment/imageUrl/createdAt 等も保持したまま長さ・型を制限する
function sanitizeFavoriteRecipe(recipe: RawInput): Record<string, unknown> | null {
  if (!recipe || typeof recipe !== 'object') return null;
  const id = sanitize(recipe.id, 60);
  if (!id) return null;

  const ingredients = (Array.isArray(recipe.ingredients) ? recipe.ingredients : [])
    .slice(0, 30)
    .map((ing, idx: number) => ({
      id: sanitize(ing?.id, 60) || `i${idx}`,
      name: sanitize(ing?.name, 50),
      amount: sanitize(ing?.amount, 30),
      ratio: Math.min(Math.max(Number(ing?.ratio) || 0, 0), 1),
      optional: Boolean(ing?.optional),
      substitutes: sanitizeArray(ing?.substitutes, 5, 30),
    }))
    .filter((i) => i.name);

  const steps = (Array.isArray(recipe.steps) ? recipe.steps : [])
    .slice(0, 30)
    .map((s, idx: number) => ({
      id: sanitize(s?.id, 60) || `s${idx}`,
      number: clampInt(s?.number, 1, 99, idx + 1),
      title: sanitize(s?.title, 100),
      description: sanitize(s?.description, 500),
      durationMinutes: clampInt(s?.durationMinutes, 0, 999, 0),
      ...(sanitize(s?.tips, 200) ? { tips: sanitize(s?.tips, 200) } : {}),
    }))
    .filter((s) => s.title || s.description);

  const nutritionSrc = recipe.nutrition && typeof recipe.nutrition === 'object'
    ? recipe.nutrition as Record<string, unknown>
    : undefined;
  const nutrition = nutritionSrc
    ? {
        calories: clampInt(nutritionSrc.calories, 0, 9999, 0),
        protein: clampInt(nutritionSrc.protein, 0, 999, 0),
        carbs: clampInt(nutritionSrc.carbs, 0, 999, 0),
        fat: clampInt(nutritionSrc.fat, 0, 999, 0),
        calorieMax: clampInt(nutritionSrc.calorieMax, 0, 9999, 800),
        proteinMax: clampInt(nutritionSrc.proteinMax, 0, 999, 50),
        carbsMax: clampInt(nutritionSrc.carbsMax, 0, 999, 60),
        fatMax: clampInt(nutritionSrc.fatMax, 0, 999, 50),
      }
    : undefined;

  const difficulty = typeof recipe.difficulty === 'string' && ['easy', 'medium', 'hard'].includes(recipe.difficulty)
    ? recipe.difficulty
    : 'medium';
  const costLevel = typeof recipe.costLevel === 'number' && [1, 2, 3].includes(recipe.costLevel)
    ? recipe.costLevel
    : 2;

  return {
    id,
    name: sanitize(recipe.name, 100) || '名称未設定',
    emoji: sanitize(recipe.emoji, 8) || '🍽️',
    description: sanitize(recipe.description, 200),
    servings: clampInt(recipe.servings, 1, 10, 2),
    totalMinutes: clampInt(recipe.totalMinutes, 5, 999, 30),
    difficulty,
    dietStyles: sanitizeArray(recipe.dietStyles, 5, 20),
    ingredients,
    steps,
    ...(nutrition ? { nutrition } : {}),
    aiComment: sanitize(recipe.aiComment, 200),
    costLevel,
    ...(sanitize(recipe.imageUrl, 500) ? { imageUrl: sanitize(recipe.imageUrl, 500) } : {}),
    createdAt: sanitize(recipe.createdAt, 40) || new Date().toISOString(),
  };
}

// ── お気に入りCRUD ────────────────────────────
async function listFavorites(userId: string): Promise<APIGatewayProxyResult> {
  const result = await dynamoClient.send(new QueryCommand({
    TableName: FAVORITES_TABLE,
    KeyConditionExpression: 'pk = :pk',
    ExpressionAttributeValues: { ':pk': `user#${userId}` },
    ScanIndexForward: false,
  }));
  const recipes = (result.Items ?? []).map((item) => item.recipe);
  return response(200, { recipes });
}

async function saveFavorite(userId: string, recipeInput: RawInput): Promise<APIGatewayProxyResult> {
  const recipe = sanitizeFavoriteRecipe(recipeInput);
  if (!recipe) {
    return response(400, { error: 'INVALID_RECIPE', message: 'レシピの形式が不正です。' });
  }
  const pk = `user#${userId}`;
  const sk = `recipe#${recipe.id}`;

  // 新規保存の場合のみ件数上限をチェック（既存の更新は上限対象外）
  const existing = await dynamoClient.send(new GetCommand({ TableName: FAVORITES_TABLE, Key: { pk, sk } }));
  if (!existing.Item) {
    const countResult = await dynamoClient.send(new QueryCommand({
      TableName: FAVORITES_TABLE,
      KeyConditionExpression: 'pk = :pk',
      ExpressionAttributeValues: { ':pk': pk },
      Select: 'COUNT',
    }));
    if ((countResult.Count ?? 0) >= FREE_FAVORITES_LIMIT) {
      return response(403, {
        error: 'FAVORITES_LIMIT_EXCEEDED',
        message: `お気に入りは${FREE_FAVORITES_LIMIT}件まで保存できます。`,
      });
    }
  }

  await dynamoClient.send(new PutCommand({
    TableName: FAVORITES_TABLE,
    Item: { pk, sk, recipe, savedAt: new Date().toISOString() },
  }));
  return response(200, { recipe });
}

async function deleteFavorite(userId: string, recipeId: string): Promise<APIGatewayProxyResult> {
  const safeId = sanitize(recipeId, 60);
  if (!safeId) return response(400, { error: 'INVALID_ID' });
  await dynamoClient.send(new DeleteCommand({
    TableName: FAVORITES_TABLE,
    Key: { pk: `user#${userId}`, sk: `recipe#${safeId}` },
  }));
  return response(200, { ok: true });
}

// ── プロンプト定義 ────────────────────────────
function buildGeneratePrompt(input: RawInput): string {
  const query    = sanitize(input.query, 100) || 'おまかせ';
  const styles   = sanitizeArray(input.dietStyles, 5, 20).join('、') || 'なし';
  const servings = Math.min(Math.max(parseInt(String(input.servings)) || 1, 1), 10);
  const minutes  = Math.min(Math.max(parseInt(String(input.maxMinutes)) || 30, 5), 180);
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

function buildAdjustPrompt(recipe: RawInput, type: string): string {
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
${JSON.stringify(sanitizeRecipe(recipe), null, 2)}`;
}

function buildAdjustIngredientsPrompt(recipe: RawInput): string {
  return `以下のレシピの食材リストが変更されました。
手順と栄養情報を最小限の変更で更新してください。
レシピの全体的なコンセプトは維持してください。
同じJSON形式で回答してください。説明文は不要です。

変更後のレシピ：
${JSON.stringify(sanitizeRecipe(recipe), null, 2)}`;
}

function buildAdjustStepPrompt(step: RawInput, type: string): string {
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


interface AtePlanInput {
  day?: unknown;
  ate?: Record<string, unknown>;
}

function buildWeeklyGeneratePrompt(atePlans: AtePlanInput[], preferences: string[]): string {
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
    const method = event.httpMethod;
    const body = event.body ? JSON.parse(event.body) : {};
    const userId = getUserId(event);

    // ── お気に入り（Bedrockを呼ばないため利用回数は消費しない） ──
    if (path.endsWith('/favorites') && method === 'GET') {
      return await listFavorites(userId);
    }
    if (path.endsWith('/favorites') && method === 'POST') {
      return await saveFavorite(userId, body.recipe);
    }
    if (method === 'DELETE' && event.pathParameters?.recipeId) {
      return await deleteFavorite(userId, event.pathParameters.recipeId);
    }

    // 全エンドポイントがBedrockを呼ぶため、一律で日次利用回数を消費する
    const usage = await checkAndIncrementUsage(userId);
    if (!usage.allowed) {
      return response(429, {
        error: 'LIMIT_EXCEEDED',
        message: '本日の利用回数上限に達しました。明日またご利用ください。',
        remaining: 0,
      });
    }

    if (path.endsWith('/generate')) {
      const prompt = buildGeneratePrompt(body.input);
      const text = await callClaude(prompt, 8192);
      const clean = text.replace(/```json|```/g, '').trim();
      const recipe = withFreshId(JSON.parse(clean));
      return response(200, { ...recipe, remaining: usage.remaining });
    }

    if (path.endsWith('/weekly-generate')) {
      const prompt = buildWeeklyGeneratePrompt(body.atePlans ?? [], body.preferences ?? []);
      const text = await callClaude(prompt, 8192);
      const clean = text.replace(/```json|```/g, '').trim();
      const result = JSON.parse(clean);
      return response(200, result);
    }

    if (path.endsWith('/adjust')) {
      const prompt = buildAdjustPrompt(body.recipe, body.type);
      const text = await callClaude(prompt, 4096);
      const clean = text.replace(/```json|```/g, '').trim();
      return response(200, withFreshId(JSON.parse(clean)));
    }

    if (path.endsWith('/adjust-ingredients')) {
      const prompt = buildAdjustIngredientsPrompt(body.recipe);
      const text = await callClaude(prompt, 4096);
      const clean = text.replace(/```json|```/g, '').trim();
      return response(200, withFreshId(JSON.parse(clean)));
    }

    if (path.endsWith('/adjust-step')) {
      const prompt = buildAdjustStepPrompt(body.step, body.type);
      const text = await callClaude(prompt, 1024);
      return response(200, { content: text.trim() });
    }

    if (path.endsWith('/suggest-ingredients')) {
      const prompt = buildSuggestIngredientsPrompt(body.ingredientName);
      const text = await callClaude(prompt, 1024);
      const clean = text.replace(/```json|```/g, '').trim();
      return response(200, { suggestions: JSON.parse(clean) });
    }

    return response(404, { error: 'Not found' });

  } catch (e) {
    // 内部エラーの詳細はCloudWatchログのみに残し、クライアントには返さない
    console.error(e);
    return response(500, {
      error: 'INTERNAL_ERROR',
      message: 'サーバーエラーが発生しました。時間をおいて再度お試しください。',
    });
  }
}