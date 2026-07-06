import OpenAI from 'openai';
import type {ChatCompletionMessageParam} from 'openai/resources/chat/completions';
import {z} from 'zod';
import {
  type UniversityInput,
  type VideoScript,
  normalizeVideoScript,
  videoScriptSchema,
} from '../shared/schemas';

export type GenerateScriptOptions = {
  apiKey?: string;
  baseURL?: string;
  model?: string;
  maxRepairAttempts?: number;
};

const defaultModel = process.env.OPENAI_MODEL ?? 'gpt-4.1-mini';
const defaultBaseURL =
  process.env.OPENAI_BASE_URL ?? process.env.OPENAI_API_BASE_URL;

const jsonOnlySystemPrompt = `你是高校保研资讯短视频的脚本结构化助手。

只允许输出一个严格 JSON 对象，不能输出 Markdown、解释、React 代码、HTML、CSS、图片提示词或视频素材描述。
AI 的职责只有：把输入数据整理成 videoScript JSON。最终图片和视频由 Remotion 根据 JSON 渲染。

videoScript 结构要求：
- theme: 蓝白黄高校资讯风格，包含 palette(primary, secondary, accent, background, text, muted)、fontFamily、footerText；可选 backgroundPreset。
- durationSeconds: 所有页面时长总和。
- pages: 3 到 12 页，每页 durationSeconds 必须在 2 到 3 秒。
- page.type 只能是 overview / rankList / policy / cta。
- 必须包含 overview、至少一个 rankList、policy、cta。
- 每页包含 title、subtitle、highlights、items、animation。
- animation.preset 只能是 bounceTitle / fadeUpCard / numberPop / slideIn / pushZoom。
- animation.transition 只能是 slide / fade / push。
- animation.textEffect 和 animation.itemTextEffect 可选，只能是 bouncePop / fadeUp / slideLeft / shineSweep / impactShake。
- theme.backgroundPreset 可选，只能是 redGoldImpact / blueCampusGlass / goldSpotlight / techGrid；未指定时使用 redGoldImpact。

内容要求：
- 不要捏造学校、年份、总人数、学院人数。
- rankList 页面要尽量覆盖所有 collegeList；每个 rankList 页面最多 6 条。
- overview 强调学校、年份、总保研人数。
- policy 从 policyKeywords 中提炼政策关注点。
- cta 使用 ctaText 引导评论学院、领取政策/白皮书/规划。
- 所有文案用简洁中文短句，适合 9:16 短视频画面。
- 数字高亮内容放在 highlights 或 items.value 中。`;

const stripCodeFence = (raw: string) =>
  raw
    .trim()
    .replace(/^```(?:json)?/i, '')
    .replace(/```$/i, '')
    .trim();

const parseJsonObject = (raw: string): unknown => {
  const cleaned = stripCodeFence(raw);
  const parsed = JSON.parse(cleaned);

  if (
    parsed &&
    typeof parsed === 'object' &&
    'videoScript' in parsed &&
    Object.keys(parsed as Record<string, unknown>).length === 1
  ) {
    return (parsed as {videoScript: unknown}).videoScript;
  }

  return parsed;
};

const validationMessage = (error: unknown) => {
  if (error instanceof z.ZodError) {
    return JSON.stringify(error.flatten(), null, 2);
  }

  if (error instanceof Error) {
    return error.message;
  }

  return String(error);
};

const validateScriptFromText = (text: string): VideoScript => {
  const parsed = parseJsonObject(text);
  return normalizeVideoScript(videoScriptSchema.parse(parsed));
};

const requestJson = async (
  openai: OpenAI,
  model: string,
  messages: ChatCompletionMessageParam[],
): Promise<string> => {
  const completion = await openai.chat.completions.create({
    model,
    messages,
    response_format: {type: 'json_object'},
    temperature: 0.35,
  });

  const content = completion.choices[0]?.message?.content;
  if (!content) {
    throw new Error('OpenAI 返回为空，无法生成 videoScript。');
  }

  return content;
};

export const generateVideoScriptWithOpenAI = async (
  input: UniversityInput,
  options: GenerateScriptOptions = {},
): Promise<VideoScript> => {
  const apiKey = options.apiKey ?? process.env.OPENAI_API_KEY;
  if (!apiKey) {
    throw new Error('缺少 OPENAI_API_KEY。请在 .env 或当前 shell 中配置后再生成脚本。');
  }

  const model = options.model ?? defaultModel;
  const baseURL = options.baseURL ?? defaultBaseURL;
  const openai = new OpenAI({
    apiKey,
    ...(baseURL ? {baseURL} : {}),
  });
  const messages: ChatCompletionMessageParam[] = [
    {role: 'system', content: jsonOnlySystemPrompt},
    {
      role: 'user',
      content: `请根据以下高校保研数据生成 videoScript JSON：\n${JSON.stringify(
        input,
        null,
        2,
      )}`,
    },
  ];

  let raw = await requestJson(openai, model, messages);

  for (let attempt = 0; attempt <= (options.maxRepairAttempts ?? 2); attempt += 1) {
    try {
      return validateScriptFromText(raw);
    } catch (error) {
      if (attempt >= (options.maxRepairAttempts ?? 2)) {
        throw new Error(`OpenAI 返回的 JSON 校验失败：${validationMessage(error)}`);
      }

      raw = await requestJson(openai, model, [
        {role: 'system', content: jsonOnlySystemPrompt},
        {
          role: 'user',
          content: `下面的 JSON 没有通过 Zod 校验。请只返回修复后的 videoScript JSON，不要更改真实数据，不要解释。\n\n校验错误：\n${validationMessage(
            error,
          )}\n\n原始 JSON：\n${raw}`,
        },
      ]);
    }
  }

  throw new Error('OpenAI JSON 修复流程异常结束。');
};
