import {Suspense, lazy, useEffect, useMemo, useRef, useState} from 'react';
import {
  ChevronLeft,
  ChevronRight,
  ClipboardPaste,
  Download,
  FileJson,
  FileSpreadsheet,
  FolderOpen,
  LayoutTemplate,
  Loader2,
  Palette,
  Play,
  Plus,
  RefreshCw,
  Trash2,
  Upload,
  Volume2,
  WandSparkles,
} from 'lucide-react';
import {FPS, getScriptDurationFrames} from '../remotion/timing';
import {createLocalVideoScript} from '../lib/localScript';
import {sampleUniversityInput, sampleVideoScript} from '../shared/sampleData';
import {
  type BackgroundPreset,
  parseVideoScript,
  type TemplateId,
  type TextEffect,
  type UniversityInput,
  type VideoScript,
  universityInputSchema,
} from '../shared/schemas';

const VideoPreview = lazy(() => import('./VideoPreview'));

type Status = {
  tone: 'idle' | 'working' | 'success' | 'error';
  message: string;
};

type AudioOption = {
  label: string;
  path: string;
  builtin: boolean;
};

type WritablePickedFile = {
  write: (data: Blob) => Promise<void>;
  close: () => Promise<void>;
};

type PickedFileHandle = {
  createWritable: () => Promise<WritablePickedFile>;
};

type PickedDirectoryHandle = {
  getFileHandle: (
    name: string,
    options: {create: true},
  ) => Promise<PickedFileHandle>;
};

type WindowWithDirectoryPicker = Window &
  typeof globalThis & {
    showDirectoryPicker?: () => Promise<PickedDirectoryHandle>;
  };

const formatJson = (value: unknown) => JSON.stringify(value, null, 2);
const appBasePath = import.meta.env.BASE_URL.replace(/\/$/, '');

const withAppBase = (path: string) => {
  const normalizedPath = path.startsWith('/') ? path : `/${path}`;

  return `${appBasePath}${normalizedPath}`;
};

const readError = async (response: Response) => {
  try {
    const body = (await response.json()) as {error?: string};
    return body.error ?? response.statusText;
  } catch {
    return response.statusText;
  }
};

const postJson = async <T,>(url: string, body: unknown): Promise<T> => {
  const response = await fetch(url, {
    method: 'POST',
    headers: {'Content-Type': 'application/json'},
    body: JSON.stringify(body),
  });

  if (!response.ok) {
    throw new Error(await readError(response));
  }

  return (await response.json()) as T;
};

const cleanOptionalText = (value: string | undefined) => {
  const trimmed = value?.trim();
  return trimmed ? trimmed : undefined;
};

const cleanOptionalColor = cleanOptionalText;

const cleanOptionalFontSize = (value: number | undefined) =>
  typeof value === 'number' && Number.isFinite(value) ? value : undefined;

type ColorInputKey =
  | 'titleTextColor'
  | 'ctaTitleTextColor'
  | 'footerTextColor'
  | 'policyKeywordsColor';

type FontSizeInputKey =
  | 'titleTextFontSize'
  | 'ctaTitleTextFontSize'
  | 'footerTextFontSize'
  | 'policyKeywordsFontSize';

type ColorControlProps = {
  value?: string;
  onChange: (value: string | undefined) => void;
  label: string;
  compact?: boolean;
};

type FontSizeControlProps = {
  value?: number;
  onChange: (value: number | undefined) => void;
  label: string;
  compact?: boolean;
};

const ColorControl = ({value, onChange, label, compact = false}: ColorControlProps) => (
  <div className={`color-control ${compact ? 'color-control-compact' : ''}`}>
    <Palette aria-hidden="true" size={compact ? 13 : 15} />
    <input
      aria-label={label}
      title={label}
      type="color"
      value={value ?? '#ffffff'}
      onChange={(event) => onChange(event.target.value)}
    />
    <button
      className="color-reset-button"
      disabled={!value}
      onClick={() => onChange(undefined)}
      type="button"
    >
      默认
    </button>
  </div>
);

const FontSizeControl = ({
  value,
  onChange,
  label,
  compact = false,
}: FontSizeControlProps) => (
  <label className={`font-size-control ${compact ? 'font-size-control-compact' : ''}`}>
    <span>{compact ? '字' : '字号'}</span>
    <input
      aria-label={label}
      inputMode="numeric"
      max={220}
      min={8}
      placeholder="默认"
      step={1}
      type="number"
      value={value ?? ''}
      onChange={(event) => {
        const raw = event.target.value.trim();
        onChange(raw ? Number(raw) : undefined);
      }}
    />
  </label>
);

const FieldStyleControls = ({
  color,
  fontSize,
  onColorChange,
  onFontSizeChange,
  label,
  compact = false,
}: {
  color?: string;
  fontSize?: number;
  onColorChange: (value: string | undefined) => void;
  onFontSizeChange: (value: number | undefined) => void;
  label: string;
  compact?: boolean;
}) => (
  <div className={`field-style-controls ${compact ? 'field-style-controls-compact' : ''}`}>
    <ColorControl
      compact={compact}
      label={`${label}字体颜色`}
      value={color}
      onChange={onColorChange}
    />
    <FontSizeControl
      compact={compact}
      label={`${label}字号`}
      value={fontSize}
      onChange={onFontSizeChange}
    />
  </div>
);

const toPublicAssetUrl = (assetPath: string) => {
  if (!assetPath) {
    return '';
  }

  if (/^https?:\/\//.test(assetPath) || assetPath.startsWith('/')) {
    return assetPath;
  }

  return withAppBase(assetPath);
};

const getDownloadFilename = (downloadUrl: string) => {
  try {
    const url = new URL(downloadUrl, window.location.href);
    const filename = decodeURIComponent(url.pathname.split('/').pop() ?? '');
    return filename || `university-info-${Date.now()}.mp4`;
  } catch {
    return `university-info-${Date.now()}.mp4`;
  }
};

const backgroundPresetOptions: Array<{label: string; value: '' | BackgroundPreset}> = [
  {label: '默认：红金粒子', value: ''},
  {label: '红金粒子', value: 'redGoldImpact'},
  {label: '红色保研率榜', value: 'redRateRanking'},
  {label: '校园门头榜单', value: 'campusGateBlur'},
  {label: '蓝白校园', value: 'blueCampusGlass'},
  {label: '金色聚光', value: 'goldSpotlight'},
  {label: '暗色科技', value: 'techGrid'},
];

const textEffectOptions: Array<{label: string; value: '' | TextEffect}> = [
  {label: '默认：弹入', value: ''},
  {label: '弹跳入场', value: 'bouncePop'},
  {label: '上浮淡入', value: 'fadeUp'},
  {label: '左滑入', value: 'slideLeft'},
  {label: '闪光扫过', value: 'shineSweep'},
  {label: '震撼抖动', value: 'impactShake'},
];

const templateOptions: Array<{
  label: string;
  value: TemplateId;
  description: string;
}> = [
  {
    label: '红金奖学金',
    value: 'redGoldScholarship',
    description: '当前奖学金 + 评论引导模板',
  },
  {
    label: '红色两列保研率榜',
    value: 'redRateRanking',
    description: '参考视频 1：院校 / 保研率',
  },
  {
    label: '校园三列保研率榜',
    value: 'campusRateRanking',
    description: '参考视频 2：院校 / 人数 / 保研率',
  },
];

const redRateRankingRows: NonNullable<UniversityInput['rankingList']> = [
  {name: '上海科技大学', rate: '46.74%'},
  {name: '上海交通大学', rate: '45.95%'},
  {name: '复旦大学', rate: '44.13%'},
  {name: '同济大学', rate: '35.54%'},
  {name: '华东师范大学', rate: '35.48%'},
  {name: '华东理工大学', rate: '24.83%'},
  {name: '上海财经大学', rate: '23.43%'},
  {name: '上海对外经贸大学', rate: '21.14%'},
  {name: '上海外国语大学', rate: '20.72%'},
  {name: '东华大学', rate: '15.12%'},
  {name: '上海音乐学院', rate: '15.00%'},
  {name: '上海体育大学', rate: '14.00%'},
  {name: '上海中医药大学', rate: '13.60%'},
  {name: '上海大学', rate: '13.47%'},
  {name: '上海海洋大学', rate: '9.29%'},
  {name: '上海理工大学', rate: '7.95%'},
  {name: '华东政法大学', rate: '6.04%'},
  {name: '上海师范大学', rate: '5.00%'},
  {name: '上海海事大学', rate: '4.89%'},
  {name: '上海电力大学', rate: '新增'},
];

const campusRateRankingRows: NonNullable<UniversityInput['rankingList']> = [
  {name: '北京大学(校本部)', count: '1954', rate: '65.07%'},
  {name: '清华大学', count: '2142', rate: '61.20%'},
  {name: '中国科学技术大学', count: '992', rate: '56.76%'},
  {name: '南京大学', count: '1381', rate: '48.05%'},
  {name: '国防科技大学', count: '/', rate: '47.60%'},
  {name: '北京航空航天大学', count: '1811', rate: '47.14%'},
  {name: '上海交通大学', count: '1807', rate: '45.95%'},
  {name: '北京理工大学', count: '1800', rate: '45.00%'},
  {name: '复旦大学', count: '1521', rate: '44.13%'},
  {name: '西安交通大学', count: '2366', rate: '41.00%'},
  {name: '中国人民大学', count: '1144', rate: '39.02%'},
  {name: '浙江大学', count: '2265', rate: '38.42%'},
  {name: '南开大学', count: '1545', rate: '37.45%'},
  {name: '华中科技大学', count: '2480', rate: '37.20%'},
  {name: '同济大学', count: '1689', rate: '35.54%'},
  {name: '华东师范大学', count: '963', rate: '35.48%'},
  {name: '西北工业大学', count: '1437', rate: '35.46%'},
  {name: '天津大学', count: '1656', rate: '35.05%'},
  {name: '北京师范大学', count: '828', rate: '34.07%'},
  {name: '哈尔滨工业大学', count: '2681', rate: '33.94%'},
  {name: '中国农业大学', count: '1140', rate: '32.56%'},
  {name: '东南大学', count: '1319', rate: '32.24%'},
  {name: '武汉大学', count: '2261', rate: '31.40%'},
  {name: '中山大学', count: '2231', rate: '30.15%'},
  {name: '电子科技大学', count: '1473', rate: '30.02%'},
  {name: '兰州大学', count: '1140', rate: '28.50%'},
  {name: '四川大学', count: '2361', rate: '28.06%'},
  {name: '厦门大学(含厦马)', count: '1614', rate: '27.83%'},
  {name: '北京大学(医学部)', count: '226', rate: '26.13%'},
  {name: '中南大学', count: '2051', rate: '25.71%'},
  {name: '西北农林科技大学', count: '1373', rate: '25.49%'},
  {name: '山东大学(含山威)', count: '2596', rate: '25.27%'},
  {name: '重庆大学', count: '1594', rate: '25.11%'},
  {name: '东北大学(本部)', count: '1216', rate: '24.77%'},
  {name: '华南理工大学', count: '1593', rate: '24.59%'},
  {name: '哈尔滨工业大学(深圳)', count: '400', rate: '24.48%'},
  {name: '湖南大学', count: '1342', rate: '24.40%'},
  {name: '大连理工大学', count: '1482', rate: '23.67%'},
  {name: '中国海洋大学', count: '979', rate: '22.36%'},
  {name: '吉林大学', count: '2105', rate: '21.68%'},
  {name: '中央民族大学', count: '614', rate: '18.61%'},
  {name: '山东大学(威海)', count: '509', rate: '15.66%'},
  {name: '哈尔滨工业大学(威海)', count: '/', rate: '15.00%'},
  {name: '东北大学(秦皇岛)', count: '287', rate: '10.90%'},
  {name: '厦门大学(马来西亚)', count: '43', rate: '6.30%'},
];

const getTemplateDefaults = (
  templateId: TemplateId,
  current: UniversityInput,
): Partial<UniversityInput> => {
  if (templateId === 'redRateRanking') {
    return {
      schoolName: '上海市高校',
      shortName: '华东师大',
      titleText: '上海市高校\n保研率排名统计',
      ctaTitleText: '评论区留下你的 “学院”',
      footerText: '',
      backgroundPreset: 'redRateRanking',
      rankTextEffect: 'bouncePop',
      rankItemTextEffect: 'fadeUp',
      ctaTextEffect: 'impactShake',
      ctaItemTextEffect: 'slideLeft',
      rankingList: redRateRankingRows,
      ctaItems: [
        {prefix: '领取 华东师大', keyword: '保研政策'},
        {prefix: '领取 华东师大', keyword: '保研白皮书'},
        {prefix: '领取 华东师大', keyword: '保研规划'},
      ],
    };
  }

  if (templateId === 'campusRateRanking') {
    return {
      titleText: '2025届985大学保研率',
      footerText: '',
      backgroundPreset: 'campusGateBlur',
      rankTextEffect: 'slideLeft',
      rankItemTextEffect: 'fadeUp',
      rankingList: campusRateRankingRows,
    };
  }

  return {
    titleText: '华南理工大学\n研究生奖学金有哪些',
    ctaTitleText: '评论区留下你的 “学院”',
    footerText: '欢迎转发给有需要的人',
    backgroundPreset: 'redGoldImpact',
    rankTextEffect: 'bouncePop',
    rankItemTextEffect: 'fadeUp',
    ctaTextEffect: 'impactShake',
    ctaItemTextEffect: 'slideLeft',
    ctaItems: [
      {prefix: '领取 华南理工', keyword: '保研政策'},
      {prefix: '领取 华南理工', keyword: '保研白皮书'},
      {prefix: '领取 华南理工', keyword: '保研规划'},
    ],
  };
};

export const App = () => {
  const [inputData, setInputData] = useState<UniversityInput>(sampleUniversityInput);
  const [jsonPasteOpen, setJsonPasteOpen] = useState(false);
  const [jsonPasteText, setJsonPasteText] = useState(formatJson(sampleUniversityInput));
  const [scriptText, setScriptText] = useState(formatJson(sampleVideoScript));
  const [script, setScript] = useState<VideoScript>(sampleVideoScript);
  const [model, setModel] = useState('gpt-5.4-mini');
  const [useOpenAI, setUseOpenAI] = useState(false);
  const [audioOptions, setAudioOptions] = useState<AudioOption[]>([]);
  const [bgmUploading, setBgmUploading] = useState(false);
  const [bgmPreviewing, setBgmPreviewing] = useState(false);
  const [folderSaving, setFolderSaving] = useState(false);
  const [previewReady, setPreviewReady] = useState(false);
  const [status, setStatus] = useState<Status>({
    tone: 'idle',
    message: '准备就绪',
  });
  const [videoUrl, setVideoUrl] = useState<string | null>(null);
  const [videoOutputPath, setVideoOutputPath] = useState<string | null>(null);
  const bgmPreviewRef = useRef<HTMLAudioElement | null>(null);
  const previewTimerRef = useRef<number | null>(null);
  const templateScrollerRef = useRef<HTMLDivElement | null>(null);
  const templateScrollTimerRef = useRef<number | null>(null);

  const durationFrames = useMemo(() => getScriptDurationFrames(script), [script]);
  const currentTemplateId = inputData.templateId ?? 'redGoldScholarship';
  const currentTemplateIndex = Math.max(
    0,
    templateOptions.findIndex((option) => option.value === currentTemplateId),
  );
  const isScholarshipTemplate = currentTemplateId === 'redGoldScholarship';
  const hasCtaPage = currentTemplateId === 'redGoldScholarship' || currentTemplateId === 'redRateRanking';
  const isCampusRankingTemplate = currentTemplateId === 'campusRateRanking';
  const isRankingTemplate = currentTemplateId !== 'redGoldScholarship';

  const clearPreviewTimer = () => {
    if (previewTimerRef.current !== null) {
      window.clearTimeout(previewTimerRef.current);
      previewTimerRef.current = null;
    }
  };

  const stopBgmPreview = () => {
    clearPreviewTimer();
    const audio = bgmPreviewRef.current;

    if (!audio) {
      return;
    }

    audio.pause();
    audio.removeAttribute('src');
    audio.load();
    setBgmPreviewing(false);
  };

  const clearTemplateScrollTimer = () => {
    if (templateScrollTimerRef.current !== null) {
      window.clearTimeout(templateScrollTimerRef.current);
      templateScrollTimerRef.current = null;
    }
  };

  useEffect(() => {
    const scroller = templateScrollerRef.current;

    if (!scroller) {
      return;
    }

    scroller.scrollTo({
      left: scroller.clientWidth * currentTemplateIndex,
      behavior: 'smooth',
    });
  }, [currentTemplateIndex]);

  useEffect(
    () => () => {
      clearPreviewTimer();
      clearTemplateScrollTimer();
    },
    [],
  );

  useEffect(() => {
    const timer = window.setTimeout(() => setPreviewReady(true), 450);

    return () => window.clearTimeout(timer);
  }, []);

  useEffect(() => {
    let cancelled = false;

    void fetch(withAppBase('/api/audio-options'))
      .then(async (response) => {
        if (!response.ok) {
          throw new Error(await readError(response));
        }
        return (await response.json()) as {options: AudioOption[]};
      })
      .then((data) => {
        if (!cancelled) {
          setAudioOptions(data.options);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setAudioOptions([
            {label: '音乐1', path: 'audio/template-bgm.mp3', builtin: true},
            {label: '音乐2', path: 'audio/template-spotlight-bgm.mp3', builtin: true},
            {label: '音乐3', path: 'audio/template-handbook-bgm.mp3', builtin: true},
          ]);
        }
      });

    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    const audio = bgmPreviewRef.current;

    if (audio) {
      audio.volume = inputData.backgroundMusicVolume ?? 0.72;
    }
  }, [inputData.backgroundMusicVolume]);

  const playBgmPreview = async (assetPath: string, labelOverride?: string) => {
    const audio = bgmPreviewRef.current;

    if (!audio || !assetPath) {
      stopBgmPreview();
      return;
    }

    const optionLabel = labelOverride ??
      audioOptions.find((option) => option.path === assetPath)?.label ?? '当前音乐';

    clearPreviewTimer();
    audio.pause();
    audio.src = toPublicAssetUrl(assetPath);
    audio.currentTime = 0;
    audio.volume = inputData.backgroundMusicVolume ?? 0.72;

    try {
      await audio.play();
      setBgmPreviewing(true);
      setStatus({tone: 'success', message: `正在试听：${optionLabel}`});
      previewTimerRef.current = window.setTimeout(() => {
        if (!audio.paused) {
          audio.pause();
        }
        setBgmPreviewing(false);
      }, 20000);
    } catch {
      setBgmPreviewing(false);
      setStatus({
        tone: 'error',
        message: '浏览器拦截了自动试听，点音频条或“试听”按钮即可播放。',
      });
    }
  };

  const handleBgmSelect = (value: string) => {
    updateTextInput('backgroundMusic', value);

    if (value) {
      void playBgmPreview(value);
      return;
    }

    stopBgmPreview();
  };

  const toggleBgmPreview = () => {
    if (bgmPreviewing) {
      stopBgmPreview();
      setStatus({tone: 'idle', message: '已停止试听'});
      return;
    }

    if (!inputData.backgroundMusic) {
      setStatus({tone: 'idle', message: '请先选择一首音乐'});
      return;
    }

    void playBgmPreview(inputData.backgroundMusic);
  };

  const normalizeInputForScript = (
    source: UniversityInput,
    templateId: TemplateId = source.templateId ?? 'redGoldScholarship',
  ): UniversityInput =>
    universityInputSchema.parse({
      ...source,
      templateId,
      shortName: cleanOptionalText(source.shortName),
      titleText: cleanOptionalText(source.titleText),
      ctaTitleText: cleanOptionalText(source.ctaTitleText),
      footerText: cleanOptionalText(source.footerText),
      titleTextColor: cleanOptionalColor(source.titleTextColor),
      ctaTitleTextColor: cleanOptionalColor(source.ctaTitleTextColor),
      footerTextColor: cleanOptionalColor(source.footerTextColor),
      policyKeywordsColor: cleanOptionalColor(source.policyKeywordsColor),
      titleTextFontSize: cleanOptionalFontSize(source.titleTextFontSize),
      ctaTitleTextFontSize: cleanOptionalFontSize(source.ctaTitleTextFontSize),
      footerTextFontSize: cleanOptionalFontSize(source.footerTextFontSize),
      policyKeywordsFontSize: cleanOptionalFontSize(source.policyKeywordsFontSize),
      backgroundMusic: cleanOptionalText(source.backgroundMusic),
      backgroundMusicVolume:
        source.backgroundMusicVolume === undefined
          ? undefined
          : Number(source.backgroundMusicVolume),
      backgroundPreset: cleanOptionalText(source.backgroundPreset) as
        | BackgroundPreset
        | undefined,
      rankTextEffect: cleanOptionalText(source.rankTextEffect) as
        | TextEffect
        | undefined,
      rankItemTextEffect: cleanOptionalText(source.rankItemTextEffect) as
        | TextEffect
        | undefined,
      ctaTextEffect: cleanOptionalText(source.ctaTextEffect) as TextEffect | undefined,
      ctaItemTextEffect: cleanOptionalText(source.ctaItemTextEffect) as
        | TextEffect
        | undefined,
      scholarshipList: source.scholarshipList
        ?.map((item) => ({
          project: item.project.trim(),
          amount: item.amount.trim(),
          projectColor: cleanOptionalColor(item.projectColor),
          amountColor: cleanOptionalColor(item.amountColor),
          projectFontSize: cleanOptionalFontSize(item.projectFontSize),
          amountFontSize: cleanOptionalFontSize(item.amountFontSize),
        }))
        .filter((item) => item.project && item.amount),
      rankingList: source.rankingList
        ?.map((item) => ({
          name: item.name.trim(),
          count: cleanOptionalText(item.count),
          rate: item.rate.trim(),
          nameColor: cleanOptionalColor(item.nameColor),
          countColor: cleanOptionalColor(item.countColor),
          rateColor: cleanOptionalColor(item.rateColor),
          nameFontSize: cleanOptionalFontSize(item.nameFontSize),
          countFontSize: cleanOptionalFontSize(item.countFontSize),
          rateFontSize: cleanOptionalFontSize(item.rateFontSize),
        }))
        .filter((item) => item.name && item.rate),
      ctaItems: source.ctaItems
        ?.map((item) => ({
          prefix: cleanOptionalText(item.prefix),
          keyword: item.keyword.trim(),
          prefixColor: cleanOptionalColor(item.prefixColor),
          keywordColor: cleanOptionalColor(item.keywordColor),
          prefixFontSize: cleanOptionalFontSize(item.prefixFontSize),
          keywordFontSize: cleanOptionalFontSize(item.keywordFontSize),
        }))
        .filter((item) => item.keyword),
    });

  const parseInput = (): UniversityInput =>
    normalizeInputForScript(inputData, currentTemplateId);

  const updateInput = <Key extends keyof UniversityInput>(
    key: Key,
    value: UniversityInput[Key],
  ) => {
    setInputData((current) => ({...current, [key]: value}));
  };

  const updateTemplate = (templateId: TemplateId) => {
    const nextInput =
      currentTemplateId === templateId
        ? {...inputData, templateId}
        : {
            ...inputData,
            ...getTemplateDefaults(templateId, inputData),
            templateId,
          };

    setInputData(nextInput);
    setVideoUrl(null);
    setVideoOutputPath(null);

    if (useOpenAI) {
      setStatus({tone: 'idle', message: '模板已切换，请生成 videoScript'});
      return;
    }

    try {
      const normalizedInput = normalizeInputForScript(nextInput, templateId);
      const nextScript = createLocalVideoScript(normalizedInput);

      setScript(nextScript);
      setScriptText(formatJson(nextScript));
      setStatus({tone: 'success', message: '模板已切换，预览已更新'});
    } catch (error) {
      setStatus({
        tone: 'error',
        message: error instanceof Error ? error.message : String(error),
      });
    }
  };

  const selectTemplatePage = (index: number) => {
    const option = templateOptions[Math.min(Math.max(index, 0), templateOptions.length - 1)];

    if (!option) {
      return;
    }

    updateTemplate(option.value);
  };

  const handleTemplateScroll = () => {
    clearTemplateScrollTimer();
    templateScrollTimerRef.current = window.setTimeout(() => {
      const scroller = templateScrollerRef.current;

      if (!scroller) {
        return;
      }

      const pageIndex = Math.round(scroller.scrollLeft / Math.max(scroller.clientWidth, 1));
      const option = templateOptions[pageIndex];

      if (option && option.value !== currentTemplateId) {
        updateTemplate(option.value);
      }
    }, 160);
  };

  const updateTextInput = (
    key:
      | 'schoolName'
      | 'shortName'
      | 'ctaText'
      | 'titleText'
      | 'ctaTitleText'
      | 'footerText'
      | 'backgroundMusic',
    value: string,
  ) => {
    updateInput(key, value as UniversityInput[typeof key]);
  };

  const updateColorInput = (key: ColorInputKey, value: string | undefined) => {
    updateInput(key, value as UniversityInput[typeof key]);
  };

  const updateFontSizeInput = (key: FontSizeInputKey, value: number | undefined) => {
    updateInput(key, value as UniversityInput[typeof key]);
  };

  const updateNumberInput = (
    key: 'year' | 'totalRecommended' | 'backgroundMusicVolume',
    value: string,
  ) => {
    if (key === 'backgroundMusicVolume' && value.trim() === '') {
      updateInput(key, undefined as UniversityInput[typeof key]);
      return;
    }

    updateInput(key, Number(value) as UniversityInput[typeof key]);
  };

  const handleBgmUpload = async (file: File | undefined) => {
    if (!file) {
      return;
    }

    setBgmUploading(true);
    setStatus({tone: 'working', message: '正在上传 BGM'});

    try {
      const form = new FormData();
      form.append('file', file);
      const response = await fetch(withAppBase('/api/upload-bgm'), {
        method: 'POST',
        body: form,
      });

      if (!response.ok) {
        throw new Error(await readError(response));
      }

      const data = (await response.json()) as {
        option: AudioOption;
        options: AudioOption[];
      };
      setAudioOptions(data.options);
      updateInput('backgroundMusic', data.option.path);
      void playBgmPreview(data.option.path, data.option.label);
      setStatus({tone: 'success', message: `BGM 已上传并选中：${data.option.label}`});
    } catch (error) {
      setStatus({
        tone: 'error',
        message: error instanceof Error ? error.message : String(error),
      });
    } finally {
      setBgmUploading(false);
    }
  };

  const updateSelectInput = (
    key:
      | 'backgroundPreset'
      | 'rankTextEffect'
      | 'rankItemTextEffect'
      | 'ctaTextEffect'
      | 'ctaItemTextEffect',
    value: string,
  ) => {
    updateInput(
      key,
      (value ? value : undefined) as UniversityInput[typeof key],
    );
  };

  const updatePolicyKeywords = (value: string) => {
    updateInput(
      'policyKeywords',
      value
        .split(/[,，、;；\n]/)
        .map((item) => item.trim())
        .filter(Boolean),
    );
  };

  const scholarshipList = inputData.scholarshipList ?? [];
  const rankingList = inputData.rankingList ?? [];
  const ctaItems = inputData.ctaItems ?? [];

  const updateScholarship = (
    index: number,
    key: 'project' | 'amount',
    value: string,
  ) => {
    const next = [...scholarshipList];
    next[index] = {...next[index], [key]: value};
    updateInput('scholarshipList', next);
  };

  const updateScholarshipColor = (
    index: number,
    key: 'projectColor' | 'amountColor',
    value: string | undefined,
  ) => {
    const next = [...scholarshipList];
    next[index] = {...next[index], [key]: value};
    updateInput('scholarshipList', next);
  };

  const updateScholarshipFontSize = (
    index: number,
    key: 'projectFontSize' | 'amountFontSize',
    value: number | undefined,
  ) => {
    const next = [...scholarshipList];
    next[index] = {...next[index], [key]: value};
    updateInput('scholarshipList', next);
  };

  const addScholarship = () => {
    updateInput('scholarshipList', [...scholarshipList, {project: '', amount: ''}]);
  };

  const removeScholarship = (index: number) => {
    updateInput(
      'scholarshipList',
      scholarshipList.filter((_, rowIndex) => rowIndex !== index),
    );
  };

  const updateRanking = (
    index: number,
    key: 'name' | 'count' | 'rate',
    value: string,
  ) => {
    const next = [...rankingList];
    next[index] = {...next[index], [key]: value};
    updateInput('rankingList', next);
  };

  const updateRankingColor = (
    index: number,
    key: 'nameColor' | 'countColor' | 'rateColor',
    value: string | undefined,
  ) => {
    const next = [...rankingList];
    next[index] = {...next[index], [key]: value};
    updateInput('rankingList', next);
  };

  const updateRankingFontSize = (
    index: number,
    key: 'nameFontSize' | 'countFontSize' | 'rateFontSize',
    value: number | undefined,
  ) => {
    const next = [...rankingList];
    next[index] = {...next[index], [key]: value};
    updateInput('rankingList', next);
  };

  const addRanking = () => {
    updateInput(
      'rankingList',
      [
        ...rankingList,
        isCampusRankingTemplate
          ? {name: '', count: '', rate: ''}
          : {name: '', rate: ''},
      ],
    );
  };

  const removeRanking = (index: number) => {
    updateInput(
      'rankingList',
      rankingList.filter((_, rowIndex) => rowIndex !== index),
    );
  };

  const updateCtaItem = (
    index: number,
    key: 'prefix' | 'keyword',
    value: string,
  ) => {
    const next = [...ctaItems];
    next[index] = {...next[index], [key]: value};
    updateInput('ctaItems', next);
  };

  const updateCtaItemColor = (
    index: number,
    key: 'prefixColor' | 'keywordColor',
    value: string | undefined,
  ) => {
    const next = [...ctaItems];
    next[index] = {...next[index], [key]: value};
    updateInput('ctaItems', next);
  };

  const updateCtaItemFontSize = (
    index: number,
    key: 'prefixFontSize' | 'keywordFontSize',
    value: number | undefined,
  ) => {
    const next = [...ctaItems];
    next[index] = {...next[index], [key]: value};
    updateInput('ctaItems', next);
  };

  const addCtaItem = () => {
    updateInput('ctaItems', [...ctaItems, {prefix: '领取 {shortName}', keyword: ''}]);
  };

  const removeCtaItem = (index: number) => {
    updateInput(
      'ctaItems',
      ctaItems.filter((_, rowIndex) => rowIndex !== index),
    );
  };

  const openJsonPaste = () => {
    setJsonPasteText(formatJson(inputData));
    setJsonPasteOpen(true);
  };

  const applyJsonPaste = () => {
    try {
      const parsed = universityInputSchema.parse(JSON.parse(jsonPasteText));
      setInputData(parsed);
      setJsonPasteText(formatJson(parsed));
      setJsonPasteOpen(false);
      setStatus({tone: 'success', message: 'JSON 已应用到左侧表单'});
    } catch (error) {
      setStatus({
        tone: 'error',
        message: error instanceof Error ? error.message : String(error),
      });
    }
  };

  const handleUpload = async (file: File | undefined) => {
    if (!file) {
      return;
    }

    setStatus({tone: 'working', message: '正在解析上传文件'});

    try {
      const form = new FormData();
      form.append('file', file);
      const response = await fetch(withAppBase('/api/parse-input'), {
        method: 'POST',
        body: form,
      });

      if (!response.ok) {
        throw new Error(await readError(response));
      }

      const data = (await response.json()) as {input: UniversityInput};
      setInputData(data.input);
      setJsonPasteText(formatJson(data.input));
      setStatus({tone: 'success', message: '输入数据已解析'});
    } catch (error) {
      setStatus({
        tone: 'error',
        message: error instanceof Error ? error.message : String(error),
      });
    }
  };

  const generateScript = async () => {
    stopBgmPreview();
    setVideoUrl(null);
    setVideoOutputPath(null);
    setStatus({
      tone: 'working',
      message: useOpenAI
        ? '正在调用 OpenAI 生成 videoScript'
        : '正在生成本地手动模板脚本',
    });

    try {
      const input = parseInput();
      const nextScript = (
        await postJson<{script: VideoScript}>(withAppBase('/api/generate-script'), {
          input,
          model,
          mock: !useOpenAI,
        })
      ).script;
      const parsed = parseVideoScript(nextScript);

      setScript(parsed);
      setScriptText(formatJson(parsed));
      setStatus({tone: 'success', message: 'videoScript 已生成并通过 Zod 校验'});
    } catch (error) {
      setStatus({
        tone: 'error',
        message: error instanceof Error ? error.message : String(error),
      });
    }
  };

  const applyScriptJson = () => {
    try {
      const parsed = parseVideoScript(JSON.parse(scriptText));
      setScript(parsed);
      setScriptText(formatJson(parsed));
      setStatus({tone: 'success', message: '脚本 JSON 已应用到预览'});
    } catch (error) {
      setStatus({
        tone: 'error',
        message: error instanceof Error ? error.message : String(error),
      });
    }
  };

  const renderMp4 = async () => {
    stopBgmPreview();
    setStatus({tone: 'working', message: '正在渲染 MP4'});
    setVideoUrl(null);
    setVideoOutputPath(null);

    try {
      const data = await postJson<{downloadUrl: string; outputPath: string}>(
        withAppBase('/api/render'),
        {script},
      );
      setVideoUrl(data.downloadUrl);
      setVideoOutputPath(data.outputPath);
      setStatus({tone: 'success', message: `视频已输出：${data.outputPath}`});
    } catch (error) {
      setStatus({
        tone: 'error',
        message: error instanceof Error ? error.message : String(error),
      });
    }
  };

  const saveVideoToFolder = async () => {
    if (!videoUrl) {
      setStatus({tone: 'idle', message: '请先渲染 MP4'});
      return;
    }

    const pickDirectory = (window as WindowWithDirectoryPicker).showDirectoryPicker;

    if (!pickDirectory) {
      if (!videoOutputPath) {
        setStatus({
          tone: 'error',
          message: '当前浏览器不支持选择文件夹保存，请先用“下载视频”。',
        });
        return;
      }

      setFolderSaving(true);
      setStatus({tone: 'working', message: '请选择视频保存文件夹'});

      try {
        const data = await postJson<{savedPath: string}>(withAppBase('/api/save-video'), {
          outputPath: videoOutputPath,
        });
        setStatus({tone: 'success', message: `视频已保存：${data.savedPath}`});
      } catch (error) {
        const message = error instanceof Error ? error.message : String(error);

        setStatus({
          tone: message === '已取消选择文件夹' ? 'idle' : 'error',
          message,
        });
      } finally {
        setFolderSaving(false);
      }

      return;
    }

    setFolderSaving(true);
    setStatus({tone: 'working', message: '请选择视频保存文件夹'});

    try {
      const directory = await pickDirectory.call(window);
      const response = await fetch(videoUrl);

      if (!response.ok) {
        throw new Error(await readError(response));
      }

      const blob = await response.blob();
      const filename = getDownloadFilename(videoUrl);
      const fileHandle = await directory.getFileHandle(filename, {create: true});
      const writable = await fileHandle.createWritable();

      await writable.write(blob);
      await writable.close();
      setStatus({tone: 'success', message: `视频已保存到选择的文件夹：${filename}`});
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);

      setStatus({
        tone: error instanceof DOMException && error.name === 'AbortError' ? 'idle' : 'error',
        message:
          error instanceof DOMException && error.name === 'AbortError'
            ? '已取消选择文件夹'
            : message,
      });
    } finally {
      setFolderSaving(false);
    }
  };

  return (
    <div className="app-shell">
      <aside className="control-panel">
        <div className="brand-row">
          <div className="brand-mark">保</div>
          <div>
            <h1>高校资讯短视频生成器</h1>
            <p>手动字段 + Remotion 高清渲染</p>
          </div>
        </div>

        <section className="panel-section">
          <div className="section-title">
            <FileSpreadsheet size={18} />
            输入数据
          </div>
          <div className="data-toolbar">
            <label className="upload-zone compact-upload">
              <Upload size={18} />
              <span>上传 JSON / XLSX</span>
              <input
                type="file"
                accept=".json,.xlsx"
                onChange={(event) => void handleUpload(event.target.files?.[0])}
              />
            </label>
            <button className="secondary-button toolbar-button" onClick={openJsonPaste}>
              <ClipboardPaste size={17} />
              粘贴 JSON
            </button>
          </div>

          {jsonPasteOpen ? (
            <div className="json-paste-panel">
              <textarea
                className="json-editor paste-editor"
                value={jsonPasteText}
                onChange={(event) => setJsonPasteText(event.target.value)}
                spellCheck={false}
              />
              <div className="mini-action-row">
                <button className="primary-button small-button" onClick={applyJsonPaste}>
                  应用 JSON
                </button>
                <button
                  className="secondary-button small-button"
                  onClick={() => setJsonPasteOpen(false)}
                >
                  收起
                </button>
              </div>
            </div>
          ) : null}

          <div className="form-card">
            <div className="section-title">
              <LayoutTemplate size={17} />
              选择模板
            </div>
            <div className="template-carousel">
              <button
                aria-label="上一个模板"
                className="template-nav-button"
                disabled={currentTemplateIndex === 0}
                onClick={() => selectTemplatePage(currentTemplateIndex - 1)}
                type="button"
              >
                <ChevronLeft size={18} />
              </button>
              <div
                className="template-carousel-window"
                onScroll={handleTemplateScroll}
                ref={templateScrollerRef}
              >
                <div className="template-carousel-track">
                  {templateOptions.map((option, index) => (
                    <button
                      aria-pressed={currentTemplateId === option.value}
                      className={`template-slide ${
                        currentTemplateId === option.value ? 'template-slide-active' : ''
                      }`}
                      key={option.value}
                      onClick={() => updateTemplate(option.value)}
                      type="button"
                    >
                      <span className="template-kicker">
                        模板 {index + 1} / {templateOptions.length}
                      </span>
                      <strong>{option.label}</strong>
                      <span>{option.description}</span>
                    </button>
                  ))}
                </div>
              </div>
              <button
                aria-label="下一个模板"
                className="template-nav-button"
                disabled={currentTemplateIndex === templateOptions.length - 1}
                onClick={() => selectTemplatePage(currentTemplateIndex + 1)}
                type="button"
              >
                <ChevronRight size={18} />
              </button>
            </div>
            <div className="template-page-dots">
              {templateOptions.map((option, index) => (
                <button
                  aria-label={`切换到${option.label}`}
                  className={`template-page-dot ${
                    currentTemplateId === option.value ? 'template-page-dot-active' : ''
                  }`}
                  key={`template-dot-${option.value}`}
                  onClick={() => selectTemplatePage(index)}
                  type="button"
                />
              ))}
            </div>
          </div>

          <div className="form-card">
            <div className="table-caption">画面文案</div>
            <label className="compact-field full-field">
              标题
              <div className="field-with-color">
                <textarea
                  value={inputData.titleText ?? ''}
                  onChange={(event) => updateTextInput('titleText', event.target.value)}
                />
                <FieldStyleControls
                  label="标题"
                  color={inputData.titleTextColor}
                  fontSize={inputData.titleTextFontSize}
                  onColorChange={(value) => updateColorInput('titleTextColor', value)}
                  onFontSizeChange={(value) =>
                    updateFontSizeInput('titleTextFontSize', value)
                  }
                />
              </div>
            </label>
            {hasCtaPage ? (
              <label className="compact-field full-field">
                评论页标题
                <div className="field-with-color">
                  <input
                    value={inputData.ctaTitleText ?? ''}
                    onChange={(event) => updateTextInput('ctaTitleText', event.target.value)}
                  />
                  <FieldStyleControls
                    label="评论页标题"
                    color={inputData.ctaTitleTextColor}
                    fontSize={inputData.ctaTitleTextFontSize}
                    onColorChange={(value) => updateColorInput('ctaTitleTextColor', value)}
                    onFontSizeChange={(value) =>
                      updateFontSizeInput('ctaTitleTextFontSize', value)
                    }
                  />
                </div>
              </label>
            ) : null}
            <label className="compact-field full-field">
              {isScholarshipTemplate ? '底部提示' : '底部提示（可留空）'}
              <div className="field-with-color">
                <input
                  value={inputData.footerText ?? ''}
                  onChange={(event) => updateTextInput('footerText', event.target.value)}
                />
                <FieldStyleControls
                  label="底部提示"
                  color={inputData.footerTextColor}
                  fontSize={inputData.footerTextFontSize}
                  onColorChange={(value) => updateColorInput('footerTextColor', value)}
                  onFontSizeChange={(value) =>
                    updateFontSizeInput('footerTextFontSize', value)
                  }
                />
              </div>
            </label>
            {isScholarshipTemplate ? (
              <label className="compact-field full-field">
                政策关键词
                <div className="field-with-color">
                  <input
                    value={inputData.policyKeywords.join('，')}
                    onChange={(event) => updatePolicyKeywords(event.target.value)}
                  />
                  <FieldStyleControls
                    label="政策关键词"
                    color={inputData.policyKeywordsColor}
                    fontSize={inputData.policyKeywordsFontSize}
                    onColorChange={(value) => updateColorInput('policyKeywordsColor', value)}
                    onFontSizeChange={(value) =>
                      updateFontSizeInput('policyKeywordsFontSize', value)
                    }
                  />
                </div>
              </label>
            ) : null}
          </div>

          <div className="form-card">
            <div className="table-caption">动态效果</div>
            <div className="field-grid">
              <label className="compact-field">
                背景效果
                <select
                  value={inputData.backgroundPreset ?? ''}
                  onChange={(event) =>
                    updateSelectInput('backgroundPreset', event.target.value)
                  }
                >
                  {backgroundPresetOptions.map((option) => (
                    <option key={option.value || 'default-background'} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>
              </label>
              <label className="compact-field">
                BGM 音乐
                <select
                  value={inputData.backgroundMusic ?? ''}
                  onChange={(event) => handleBgmSelect(event.target.value)}
                >
                  <option value="">模板默认 BGM</option>
                  {audioOptions.map((option) => (
                    <option key={option.path} value={option.path}>
                      {option.label}
                    </option>
                  ))}
                </select>
              </label>
              <button
                className="icon-text-button bgm-preview-button"
                disabled={!inputData.backgroundMusic && !bgmPreviewing}
                onClick={toggleBgmPreview}
                type="button"
              >
                <Volume2 size={16} />
                {bgmPreviewing ? '停止试听' : '试听'}
              </button>
              <label className="compact-field">
                BGM 音量
                <input
                  inputMode="decimal"
                  min={0}
                  max={1}
                  step={0.05}
                  type="number"
                  value={inputData.backgroundMusicVolume ?? ''}
                  placeholder="默认"
                  onChange={(event) =>
                    updateNumberInput('backgroundMusicVolume', event.target.value)
                  }
                />
              </label>
              <label className="upload-zone compact-upload bgm-upload">
                <Upload size={16} />
                <span>{bgmUploading ? '上传中...' : '上传 BGM'}</span>
                <input
                  type="file"
                  accept=".mp3,.wav,.m4a,.aac,.mp4,.ogg,audio/*"
                  disabled={bgmUploading}
                  onChange={(event) => void handleBgmUpload(event.target.files?.[0])}
                />
              </label>
              <audio
                ref={bgmPreviewRef}
                className={`bgm-preview-player ${
                  inputData.backgroundMusic ? '' : 'bgm-preview-player-empty'
                }`}
                controls
                preload="none"
                onEnded={() => {
                  clearPreviewTimer();
                  setBgmPreviewing(false);
                }}
                onPause={() => setBgmPreviewing(false)}
                onPlay={() => setBgmPreviewing(true)}
              />
              <label className="compact-field">
                {isRankingTemplate ? '榜单标题' : '奖学金标题'}
                <select
                  value={inputData.rankTextEffect ?? ''}
                  onChange={(event) =>
                    updateSelectInput('rankTextEffect', event.target.value)
                  }
                >
                  {textEffectOptions.map((option) => (
                    <option key={`rank-title-${option.value || 'default'}`} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>
              </label>
              <label className="compact-field">
                {isRankingTemplate ? '榜单条目' : '奖学金列表'}
                <select
                  value={inputData.rankItemTextEffect ?? ''}
                  onChange={(event) =>
                    updateSelectInput('rankItemTextEffect', event.target.value)
                  }
                >
                  {textEffectOptions.map((option) => (
                    <option key={`rank-item-${option.value || 'default'}`} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>
              </label>
              {hasCtaPage ? (
                <>
                  <label className="compact-field">
                    评论标题
                    <select
                      value={inputData.ctaTextEffect ?? ''}
                      onChange={(event) => updateSelectInput('ctaTextEffect', event.target.value)}
                    >
                      {textEffectOptions.map((option) => (
                        <option key={`cta-title-${option.value || 'default'}`} value={option.value}>
                          {option.label}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label className="compact-field">
                    评论条目
                    <select
                      value={inputData.ctaItemTextEffect ?? ''}
                      onChange={(event) =>
                        updateSelectInput('ctaItemTextEffect', event.target.value)
                      }
                    >
                      {textEffectOptions.map((option) => (
                        <option key={`cta-item-${option.value || 'default'}`} value={option.value}>
                          {option.label}
                        </option>
                      ))}
                    </select>
                  </label>
                </>
              ) : null}
            </div>
          </div>

          {isScholarshipTemplate ? (
            <div className="form-card">
              <div className="table-title-row">
                <div className="table-caption">奖学金列表</div>
                <button className="icon-text-button" onClick={addScholarship}>
                  <Plus size={16} />
                  加一行
                </button>
              </div>
              <div className="manual-table scholarship-table">
                <div className="manual-table-head">
                  <span>资助项目</span>
                  <span>资助金额</span>
                  <span />
                </div>
                {scholarshipList.map((item, index) => (
                  <div className="manual-table-row" key={`scholarship-${index}`}>
                    <div className="cell-editor">
                      <input
                        value={item.project}
                        onChange={(event) =>
                          updateScholarship(index, 'project', event.target.value)
                        }
                      />
                      <FieldStyleControls
                        compact
                        label={`第${index + 1}行资助项目`}
                        color={item.projectColor}
                        fontSize={item.projectFontSize}
                        onColorChange={(value) =>
                          updateScholarshipColor(index, 'projectColor', value)
                        }
                        onFontSizeChange={(value) =>
                          updateScholarshipFontSize(index, 'projectFontSize', value)
                        }
                      />
                    </div>
                    <div className="cell-editor">
                      <input
                        value={item.amount}
                        onChange={(event) =>
                          updateScholarship(index, 'amount', event.target.value)
                        }
                      />
                      <FieldStyleControls
                        compact
                        label={`第${index + 1}行资助金额`}
                        color={item.amountColor}
                        fontSize={item.amountFontSize}
                        onColorChange={(value) =>
                          updateScholarshipColor(index, 'amountColor', value)
                        }
                        onFontSizeChange={(value) =>
                          updateScholarshipFontSize(index, 'amountFontSize', value)
                        }
                      />
                    </div>
                    <button
                      className="icon-button"
                      onClick={() => removeScholarship(index)}
                      aria-label="删除奖学金行"
                    >
                      <Trash2 size={15} />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <div className="form-card">
              <div className="table-title-row">
                <div className="table-caption">
                  {isCampusRankingTemplate ? '三列保研率榜单' : '两列保研率榜单'}
                </div>
                <button className="icon-text-button" onClick={addRanking}>
                  <Plus size={16} />
                  加一行
                </button>
              </div>
              <div className="manual-table ranking-table">
                <div
                  className={`manual-table-head ${
                    isCampusRankingTemplate ? 'ranking-three' : 'ranking-two'
                  }`}
                >
                  <span>院校</span>
                  {isCampusRankingTemplate ? <span>保研人数</span> : null}
                  <span>保研率</span>
                  <span />
                </div>
                {rankingList.map((item, index) => (
                  <div
                    className={`manual-table-row ${
                      isCampusRankingTemplate ? 'ranking-three' : 'ranking-two'
                    }`}
                    key={`ranking-${index}`}
                  >
                    <div className="cell-editor">
                      <input
                        value={item.name}
                        onChange={(event) => updateRanking(index, 'name', event.target.value)}
                      />
                      <FieldStyleControls
                        compact
                        label={`第${index + 1}行院校`}
                        color={item.nameColor}
                        fontSize={item.nameFontSize}
                        onColorChange={(value) =>
                          updateRankingColor(index, 'nameColor', value)
                        }
                        onFontSizeChange={(value) =>
                          updateRankingFontSize(index, 'nameFontSize', value)
                        }
                      />
                    </div>
                    {isCampusRankingTemplate ? (
                      <div className="cell-editor">
                        <input
                          value={item.count ?? ''}
                          onChange={(event) =>
                            updateRanking(index, 'count', event.target.value)
                          }
                        />
                        <FieldStyleControls
                          compact
                          label={`第${index + 1}行保研人数`}
                          color={item.countColor}
                          fontSize={item.countFontSize}
                          onColorChange={(value) =>
                            updateRankingColor(index, 'countColor', value)
                          }
                          onFontSizeChange={(value) =>
                            updateRankingFontSize(index, 'countFontSize', value)
                          }
                        />
                      </div>
                    ) : null}
                    <div className="cell-editor">
                      <input
                        value={item.rate}
                        onChange={(event) => updateRanking(index, 'rate', event.target.value)}
                      />
                      <FieldStyleControls
                        compact
                        label={`第${index + 1}行保研率`}
                        color={item.rateColor}
                        fontSize={item.rateFontSize}
                        onColorChange={(value) =>
                          updateRankingColor(index, 'rateColor', value)
                        }
                        onFontSizeChange={(value) =>
                          updateRankingFontSize(index, 'rateFontSize', value)
                        }
                      />
                    </div>
                    <button
                      className="icon-button"
                      onClick={() => removeRanking(index)}
                      aria-label="删除榜单行"
                    >
                      <Trash2 size={15} />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {hasCtaPage ? (
            <div className="form-card">
              <div className="table-title-row">
                <div className="table-caption">评论领取文案</div>
                <button className="icon-text-button" onClick={addCtaItem}>
                  <Plus size={16} />
                  加一行
                </button>
              </div>
              <div className="manual-table cta-table">
                <div className="manual-table-head">
                  <span>前缀</span>
                  <span>领取内容</span>
                  <span />
                </div>
                {ctaItems.map((item, index) => (
                  <div className="manual-table-row" key={`cta-${index}`}>
                    <div className="cell-editor">
                      <input
                        value={item.prefix ?? ''}
                        onChange={(event) => updateCtaItem(index, 'prefix', event.target.value)}
                      />
                      <FieldStyleControls
                        compact
                        label={`第${index + 1}行领取前缀`}
                        color={item.prefixColor}
                        fontSize={item.prefixFontSize}
                        onColorChange={(value) =>
                          updateCtaItemColor(index, 'prefixColor', value)
                        }
                        onFontSizeChange={(value) =>
                          updateCtaItemFontSize(index, 'prefixFontSize', value)
                        }
                      />
                    </div>
                    <div className="cell-editor">
                      <input
                        value={item.keyword}
                        onChange={(event) => updateCtaItem(index, 'keyword', event.target.value)}
                      />
                      <FieldStyleControls
                        compact
                        label={`第${index + 1}行领取内容`}
                        color={item.keywordColor}
                        fontSize={item.keywordFontSize}
                        onColorChange={(value) =>
                          updateCtaItemColor(index, 'keywordColor', value)
                        }
                        onFontSizeChange={(value) =>
                          updateCtaItemFontSize(index, 'keywordFontSize', value)
                        }
                      />
                    </div>
                    <button
                      className="icon-button"
                      onClick={() => removeCtaItem(index)}
                      aria-label="删除领取文案行"
                    >
                      <Trash2 size={15} />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          ) : null}
        </section>

        <section className="panel-section">
          <div className="section-title">
            <WandSparkles size={18} />
            本地脚本生成
          </div>
          <label className="toggle-row">
            <input
              type="checkbox"
              checked={useOpenAI}
              onChange={(event) => setUseOpenAI(event.target.checked)}
            />
            <span>使用 OpenAI 生成脚本（默认关闭）</span>
          </label>
          {useOpenAI ? (
            <label className="field-label">
              OpenAI Model
              <input
                value={model}
                onChange={(event) => setModel(event.target.value)}
                placeholder="gpt-4.1-mini"
              />
            </label>
          ) : null}
          <button className="primary-button" onClick={() => void generateScript()}>
            {status.tone === 'working' ? <Loader2 className="spin" size={18} /> : <WandSparkles size={18} />}
            生成 videoScript
          </button>
        </section>
      </aside>

      <main className="preview-panel">
        <div className="topbar">
          <div>
            <strong>1080 x 1920</strong>
            <span>{Math.round((durationFrames / FPS) * 10) / 10}s / 30fps</span>
          </div>
          <div className={`status-pill status-${status.tone}`}>
            {status.tone === 'working' ? <Loader2 className="spin" size={16} /> : null}
            {status.message}
          </div>
        </div>

        <div className="preview-stage">
          <div className="phone-frame">
            {previewReady ? (
              <Suspense
                fallback={
                  <div className="preview-loading">
                    <Loader2 className="spin" size={22} />
                    正在加载预览
                  </div>
                }
              >
                <VideoPreview durationFrames={durationFrames} script={script} />
              </Suspense>
            ) : (
              <div className="preview-loading">
                <Loader2 className="spin" size={22} />
                正在准备预览
              </div>
            )}
          </div>
        </div>

        <div className="action-row">
          <button className="secondary-button" onClick={applyScriptJson}>
            <RefreshCw size={18} />
            应用脚本 JSON
          </button>
          <button className="primary-button" onClick={() => void renderMp4()}>
            <Play size={18} />
            渲染 MP4
          </button>
          {videoUrl ? (
            <>
              <button
                className="download-link"
                disabled={folderSaving}
                onClick={() => void saveVideoToFolder()}
                type="button"
              >
                {folderSaving ? <Loader2 className="spin" size={18} /> : <FolderOpen size={18} />}
                保存到文件夹
              </button>
              <a className="download-link browser-download-link" href={videoUrl} download>
                <Download size={18} />
                下载视频
              </a>
            </>
          ) : (
            <button className="download-link download-link-disabled" disabled>
              <Download size={18} />
              下载视频
            </button>
          )}
        </div>
      </main>

      <aside className="script-panel">
        <div className="section-title script-title">
          <FileJson size={18} />
          videoScript JSON
        </div>
        <textarea
          className="json-editor script-editor"
          value={scriptText}
          onChange={(event) => setScriptText(event.target.value)}
          spellCheck={false}
        />
        <div className="storyboard">
          {script.pages.map((page, index) => (
            <div className="storyboard-row" key={page.id ?? index}>
              <span>{String(index + 1).padStart(2, '0')}</span>
              <div>
                <strong>{page.title}</strong>
                <small>
                  {page.type} · {page.durationSeconds}s · {page.animation.preset} ·{' '}
                  {page.animation.textEffect ?? 'default'}
                </small>
              </div>
            </div>
          ))}
        </div>
      </aside>
    </div>
  );
};
