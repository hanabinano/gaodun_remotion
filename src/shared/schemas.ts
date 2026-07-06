import {z} from 'zod';

const nonEmptyText = z.preprocess(
  (value) => (typeof value === 'string' ? value.trim() : value),
  z.string().min(1),
);

const emptyToUndefined = (value: unknown) =>
  typeof value === 'string' && value.trim() === '' ? undefined : value;

const defaultText = (fallback: string) =>
  z.preprocess(emptyToUndefined, nonEmptyText.default(fallback));

const defaultYear = z.preprocess(
  emptyToUndefined,
  z.coerce.number().int().min(2000).max(2100).default(2025),
);

const defaultNonnegativeInteger = z.preprocess(
  emptyToUndefined,
  z.coerce.number().int().nonnegative().default(0),
);

const textValue = z.preprocess((value) => {
  if (typeof value === 'number') {
    return String(value);
  }

  if (typeof value === 'string') {
    return value.trim();
  }

  return value;
}, z.string().min(1));

const stringArray = z.preprocess((value) => {
  if (Array.isArray(value)) {
    return value.map((item) => String(item).trim()).filter(Boolean);
  }

  if (typeof value === 'string') {
    return value
      .split(/[,，、;；\n]/)
      .map((item) => item.trim())
      .filter(Boolean);
  }

  if (value == null) {
    return [];
  }

  return value;
}, z.array(nonEmptyText).default([]));

const optionalColor = z.preprocess(
  emptyToUndefined,
  z
    .string()
    .regex(/^#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/, '颜色必须是 #RGB 或 #RRGGBB 格式')
    .optional(),
);

const optionalFontSize = z.preprocess(
  emptyToUndefined,
  z.coerce.number().min(8).max(220).optional(),
);

const backgroundPresetAliases: Record<string, string> = {
  默认: 'redGoldImpact',
  红金粒子: 'redGoldImpact',
  红金冲击: 'redGoldImpact',
  蓝白校园: 'blueCampusGlass',
  校园玻璃: 'blueCampusGlass',
  金色聚光: 'goldSpotlight',
  聚光舞台: 'goldSpotlight',
  暗色科技: 'techGrid',
  科技网格: 'techGrid',
  红色榜单: 'redRateRanking',
  红色保研率榜: 'redRateRanking',
  校园门头: 'campusGateBlur',
  校园榜单: 'campusGateBlur',
};

const textEffectAliases: Record<string, string> = {
  默认: 'bouncePop',
  弹入: 'bouncePop',
  弹跳入场: 'bouncePop',
  上浮淡入: 'fadeUp',
  淡入上浮: 'fadeUp',
  左滑入: 'slideLeft',
  滑入: 'slideLeft',
  闪光扫过: 'shineSweep',
  扫光: 'shineSweep',
  震撼抖动: 'impactShake',
  冲击抖动: 'impactShake',
};

const templateIdAliases: Record<string, string> = {
  默认: 'redGoldScholarship',
  当前模板: 'redGoldScholarship',
  红金奖学金: 'redGoldScholarship',
  奖学金模板: 'redGoldScholarship',
  两列红榜: 'redRateRanking',
  红色保研率榜: 'redRateRanking',
  模板1: 'redRateRanking',
  三列校园榜: 'campusRateRanking',
  校园保研率榜: 'campusRateRanking',
  模板2: 'campusRateRanking',
};

const mapAlias = (aliases: Record<string, string>) => (value: unknown) => {
  if (typeof value !== 'string') {
    return value;
  }

  const trimmed = value.trim();
  return aliases[trimmed] ?? trimmed;
};

export const backgroundPresetSchema = z.preprocess(mapAlias(backgroundPresetAliases), z.enum([
  'redGoldImpact',
  'blueCampusGlass',
  'goldSpotlight',
  'techGrid',
  'redRateRanking',
  'campusGateBlur',
]));

export const textEffectSchema = z.preprocess(mapAlias(textEffectAliases), z.enum([
  'bouncePop',
  'fadeUp',
  'slideLeft',
  'shineSweep',
  'impactShake',
]));

export const templateIdSchema = z.preprocess(mapAlias(templateIdAliases), z.enum([
  'redGoldScholarship',
  'redRateRanking',
  'campusRateRanking',
]));

export const collegeInputSchema = z.object({
  name: nonEmptyText,
  count: z.coerce.number().int().nonnegative(),
});

export const scholarshipInputSchema = z.object({
  project: nonEmptyText,
  amount: textValue,
  projectColor: optionalColor,
  amountColor: optionalColor,
  projectFontSize: optionalFontSize,
  amountFontSize: optionalFontSize,
});

export const rankingInputSchema = z.object({
  name: nonEmptyText,
  count: textValue.optional(),
  rate: textValue,
  nameColor: optionalColor,
  countColor: optionalColor,
  rateColor: optionalColor,
  nameFontSize: optionalFontSize,
  countFontSize: optionalFontSize,
  rateFontSize: optionalFontSize,
});

export const ctaInputSchema = z.object({
  prefix: nonEmptyText.optional(),
  keyword: textValue,
  prefixColor: optionalColor,
  keywordColor: optionalColor,
  prefixFontSize: optionalFontSize,
  keywordFontSize: optionalFontSize,
});

export const universityInputSchema = z
  .object({
    templateId: templateIdSchema.optional(),
    schoolName: defaultText('画面主题'),
    shortName: nonEmptyText.optional(),
    year: defaultYear,
    totalRecommended: defaultNonnegativeInteger,
    collegeList: z.array(collegeInputSchema).min(1),
    policyKeywords: stringArray,
    ctaText: nonEmptyText,
    titleText: nonEmptyText.optional(),
    ctaTitleText: nonEmptyText.optional(),
    footerText: nonEmptyText.optional(),
    titleTextColor: optionalColor,
    ctaTitleTextColor: optionalColor,
    footerTextColor: optionalColor,
    policyKeywordsColor: optionalColor,
    titleTextFontSize: optionalFontSize,
    ctaTitleTextFontSize: optionalFontSize,
    footerTextFontSize: optionalFontSize,
    policyKeywordsFontSize: optionalFontSize,
    backgroundMusic: nonEmptyText.optional(),
    backgroundMusicVolume: z.coerce.number().min(0).max(1).optional(),
    backgroundPreset: backgroundPresetSchema.optional(),
    rankTextEffect: textEffectSchema.optional(),
    rankItemTextEffect: textEffectSchema.optional(),
    ctaTextEffect: textEffectSchema.optional(),
    ctaItemTextEffect: textEffectSchema.optional(),
    scholarshipList: z.array(scholarshipInputSchema).optional(),
    rankingList: z.array(rankingInputSchema).optional(),
    ctaItems: z.array(ctaInputSchema).optional(),
  })
  .transform((input) => ({
    ...input,
    shortName: input.shortName ?? input.schoolName,
  }));

export type UniversityInput = z.infer<typeof universityInputSchema>;

export const pageTypeSchema = z.enum(['overview', 'rankList', 'policy', 'cta']);
export const animationPresetSchema = z.enum([
  'bounceTitle',
  'fadeUpCard',
  'numberPop',
  'slideIn',
  'pushZoom',
]);
export const transitionSchema = z.enum(['slide', 'fade', 'push']);

export const themeSchema = z.object({
  name: nonEmptyText,
  templateId: templateIdSchema.optional(),
  palette: z.object({
    primary: nonEmptyText,
    secondary: nonEmptyText,
    accent: nonEmptyText,
    background: nonEmptyText,
    text: nonEmptyText,
    muted: nonEmptyText,
  }),
  fontFamily: nonEmptyText.optional(),
  footerText: nonEmptyText.optional(),
  footerTextColor: optionalColor,
  footerTextFontSize: optionalFontSize,
  backgroundImage: nonEmptyText.optional(),
  backgroundPreset: backgroundPresetSchema.optional(),
  backgroundMusic: nonEmptyText.optional(),
  backgroundMusicVolume: z.coerce.number().min(0).max(1).optional(),
});

export const videoHighlightSchema = z.object({
  label: nonEmptyText,
  value: textValue,
  tone: z.enum(['primary', 'accent', 'neutral']).default('accent'),
  labelColor: optionalColor,
  valueColor: optionalColor,
  labelFontSize: optionalFontSize,
  valueFontSize: optionalFontSize,
});

export const videoItemSchema = z.object({
  label: nonEmptyText,
  value: textValue,
  meta: textValue.optional(),
  emphasis: z.enum(['normal', 'strong']).default('normal'),
  labelColor: optionalColor,
  valueColor: optionalColor,
  metaColor: optionalColor,
  labelFontSize: optionalFontSize,
  valueFontSize: optionalFontSize,
  metaFontSize: optionalFontSize,
});

export const videoPageSchema = z.object({
  id: nonEmptyText.optional(),
  type: pageTypeSchema,
  title: nonEmptyText,
  titleColor: optionalColor,
  titleFontSize: optionalFontSize,
  subtitle: textValue.optional(),
  subtitleColor: optionalColor,
  subtitleFontSize: optionalFontSize,
  highlights: z.array(videoHighlightSchema).default([]),
  items: z.array(videoItemSchema).default([]),
  durationSeconds: z.coerce.number().min(2).max(14),
  animation: z.object({
    preset: animationPresetSchema,
    transition: transitionSchema,
    textEffect: textEffectSchema.optional(),
    itemTextEffect: textEffectSchema.optional(),
  }),
});

export const videoScriptSchema = z
  .object({
    theme: themeSchema,
    durationSeconds: z.coerce.number().min(2).max(90),
    pages: z.array(videoPageSchema).min(1).max(12),
  })
  .superRefine((script, ctx) => {
    const pageTypes = new Set(script.pages.map((page) => page.type));
    const templateId = script.theme.templateId ?? 'redGoldScholarship';

    if (!pageTypes.has('rankList')) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['pages'],
        message: 'videoScript.pages must include at least one rankList page.',
      });
    }

    if (templateId === 'redGoldScholarship' && !pageTypes.has('cta')) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['pages'],
        message: 'videoScript.pages must include a cta page.',
      });
    }
  });

export type VideoScript = z.infer<typeof videoScriptSchema>;
export type VideoPage = z.infer<typeof videoPageSchema>;
export type BackgroundPreset = z.infer<typeof backgroundPresetSchema>;
export type TextEffect = z.infer<typeof textEffectSchema>;
export type TemplateId = z.infer<typeof templateIdSchema>;

export const normalizeVideoScript = (script: VideoScript): VideoScript => {
  const pages = script.pages.map((page, index) => ({
    ...page,
    id: page.id ?? `${page.type}-${index + 1}`,
    durationSeconds: Math.min(14, Math.max(2, page.durationSeconds)),
    animation: {
      ...page.animation,
      textEffect: page.animation.textEffect ?? 'bouncePop',
      itemTextEffect: page.animation.itemTextEffect ?? 'fadeUp',
    },
  }));

  const durationSeconds = Number(
    pages.reduce((total, page) => total + page.durationSeconds, 0).toFixed(2),
  );

  return {
    ...script,
    theme: {
      ...script.theme,
      templateId: script.theme.templateId ?? 'redGoldScholarship',
      backgroundPreset: script.theme.backgroundPreset ?? 'redGoldImpact',
    },
    durationSeconds,
    pages,
  };
};

export const parseVideoScript = (value: unknown): VideoScript =>
  normalizeVideoScript(videoScriptSchema.parse(value));
