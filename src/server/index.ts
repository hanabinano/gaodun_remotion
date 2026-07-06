import 'dotenv/config';
import {execFile} from 'node:child_process';
import fs from 'node:fs/promises';
import path from 'node:path';
import {promisify} from 'node:util';
import express from 'express';
import multer from 'multer';
import {z} from 'zod';
import {writeJsonFile} from '../lib/files';
import {parseUniversityInputBuffer, parseUniversityInputJson} from '../lib/inputParser';
import {createLocalVideoScript} from '../lib/localScript';
import {generateVideoScriptWithOpenAI} from '../lib/openaiScript';
import {renderFastVideo, warmupRenderer} from '../lib/render';
import {sampleUniversityInput} from '../shared/sampleData';
import {parseVideoScript} from '../shared/schemas';

const app = express();
const execFileAsync = promisify(execFile);
const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 30 * 1024 * 1024,
  },
});
const port = Number(process.env.PORT ?? 8787);
const normalizeBasePath = (value: string | undefined) => {
  const trimmed = value?.trim().replace(/\/+$/, '') ?? '';

  if (!trimmed || trimmed === '/') {
    return '';
  }

  return trimmed.startsWith('/') ? trimmed : `/${trimmed}`;
};
const basePath = normalizeBasePath(process.env.BASE_PATH);
const outputsDir = path.resolve(process.cwd(), 'outputs');
const distDir = path.resolve(process.cwd(), 'dist');
const publicDir = path.resolve(process.cwd(), 'public');
const publicAudioDir = path.resolve(process.cwd(), 'public/audio');
const libraryAudioDir = path.join(publicAudioDir, 'library');
const uploadsAudioDir = path.join(publicAudioDir, 'uploads');
const supportedAudioExtensions = new Set(['.mp3', '.wav', '.m4a', '.aac', '.mp4', '.ogg']);
type AudioOption = {
  label: string;
  path: string;
  builtin: boolean;
};
let audioOptionsCache: {expiresAt: number; options: AudioOption[]} | null = null;
let activeRenderPromise: Promise<unknown> | null = null;

const generateRequestSchema = z.object({
  input: z.unknown(),
  model: z.string().optional(),
  mock: z.boolean().optional(),
});

const renderRequestSchema = z.object({
  script: z.unknown(),
});

const saveVideoRequestSchema = z
  .object({
    outputPath: z.string().optional(),
    downloadUrl: z.string().optional(),
  })
  .refine((value) => value.outputPath || value.downloadUrl, {
    message: '请先渲染视频后再选择保存文件夹。',
  });

const withStatus = (message: string, status: number) =>
  Object.assign(new Error(message), {status});

const publicPath = (urlPath: string) => `${basePath}${urlPath}`;

const safeAudioName = (name: string) => {
  const extension = path.extname(name).toLowerCase();
  const base = path
    .basename(name, extension)
    .replace(/[^\w\u3400-\u9fff-]+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 48);

  return `${base || 'bgm'}-${Date.now()}${extension}`;
};

const audioLabel = (filename: string) => path.basename(filename, path.extname(filename));

const musicIndex = (filename: string) => {
  const match = /^音乐(\d+)$/u.exec(audioLabel(filename));
  return match ? Number(match[1]) : null;
};

const sortAudioNames = (first: string, second: string) => {
  const firstIndex = musicIndex(first);
  const secondIndex = musicIndex(second);

  if (firstIndex !== null && secondIndex !== null) {
    return firstIndex - secondIndex;
  }

  if (firstIndex !== null) {
    return -1;
  }

  if (secondIndex !== null) {
    return 1;
  }

  return audioLabel(first).localeCompare(audioLabel(second), 'zh-CN', {
    numeric: true,
  });
};

const readAudioFolder = async (
  directory: string,
  publicPrefix: string,
  builtin: boolean,
) => {
  const names = await fs.readdir(directory).catch(() => []);

  return names
    .filter((name) => supportedAudioExtensions.has(path.extname(name).toLowerCase()))
    .sort(sortAudioNames)
    .map((name) => ({
      label: audioLabel(name),
      path: `${publicPrefix}/${name}`,
      builtin,
    }));
};

const readAudioOptions = async (): Promise<AudioOption[]> => {
  if (audioOptionsCache && audioOptionsCache.expiresAt > Date.now()) {
    return audioOptionsCache.options;
  }

  const builtInFallback = [
    {label: '默认奖学金 BGM', path: 'audio/template-bgm.mp3', builtin: true},
    {label: '红色榜单 BGM', path: 'audio/template-spotlight-bgm.mp3', builtin: true},
    {label: '校园榜单 BGM', path: 'audio/template-handbook-bgm.mp3', builtin: true},
  ];

  const library = await readAudioFolder(libraryAudioDir, 'audio/library', true);
  await fs.mkdir(uploadsAudioDir, {recursive: true});
  const uploads = await readAudioFolder(uploadsAudioDir, 'audio/uploads', false);

  const options = [...(library.length > 0 ? library : builtInFallback), ...uploads];
  audioOptionsCache = {
    expiresAt: Date.now() + 60_000,
    options,
  };

  return options;
};

const isInsideDirectory = (target: string, directory: string) => {
  const relative = path.relative(directory, target);
  return relative === '' || (!relative.startsWith('..') && !path.isAbsolute(relative));
};

const resolveRenderedVideoPath = (value: z.infer<typeof saveVideoRequestSchema>) => {
  const sourcePath = value.outputPath
    ? path.resolve(value.outputPath)
    : path.join(
        outputsDir,
        path.basename(decodeURIComponent(new URL(value.downloadUrl ?? '', 'http://localhost').pathname)),
      );

  if (!isInsideDirectory(sourcePath, outputsDir)) {
    throw withStatus('只能保存本项目 outputs 目录中的视频。', 403);
  }

  if (path.extname(sourcePath).toLowerCase() !== '.mp4') {
    throw withStatus('当前仅支持保存 MP4 文件。', 400);
  }

  return sourcePath;
};

const chooseFolderOnMac = async () => {
  if (process.platform !== 'darwin') {
    throw withStatus('当前系统不支持后台选择文件夹，请使用浏览器下载。', 400);
  }

  try {
    const {stdout} = await execFileAsync('osascript', [
      '-e',
      'POSIX path of (choose folder with prompt "选择视频保存文件夹")',
    ]);
    return stdout.trim();
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);

    if (message.includes('-128') || message.includes('User canceled')) {
      throw withStatus('已取消选择文件夹', 499);
    }

    throw error;
  }
};

app.use((request, _response, next) => {
  if (basePath && (request.url === basePath || request.url.startsWith(`${basePath}/`))) {
    request.url = request.url.slice(basePath.length) || '/';
  }

  next();
});

app.use(express.json({limit: '12mb'}));
app.use('/renders', express.static(outputsDir));
app.use(
  '/assets',
  express.static(path.join(distDir, 'assets'), {
    immutable: true,
    maxAge: '1y',
  }),
);
app.use('/audio', express.static(publicAudioDir, {maxAge: '7d'}));
app.use('/images', express.static(path.join(publicDir, 'images'), {maxAge: '7d'}));

app.use((request, response, next) => {
  if (!request.path.startsWith('/api')) {
    next();
    return;
  }

  const startedAt = Date.now();
  response.on('finish', () => {
    const durationMs = Date.now() - startedAt;
    console.log(
      `${request.method} ${request.path} -> ${response.statusCode} ${durationMs}ms`,
    );
  });
  next();
});

const sendError = (response: express.Response, error: unknown) => {
  const message = error instanceof Error ? error.message : String(error);
  const status =
    typeof error === 'object' &&
    error !== null &&
    'status' in error &&
    typeof error.status === 'number'
      ? error.status
      : 400;
  response.status(status).json({error: message});
};

app.get('/api/health', (_request, response) => {
  response.json({ok: true});
});

app.get('/api/sample-input', (_request, response) => {
  response.json({input: sampleUniversityInput});
});

app.get('/api/audio-options', async (_request, response) => {
  try {
    response.json({options: await readAudioOptions()});
  } catch (error) {
    sendError(response, error);
  }
});

app.post('/api/upload-bgm', upload.single('file'), async (request, response) => {
  try {
    if (!request.file) {
      throw new Error('请上传音频文件。');
    }

    const extension = path.extname(request.file.originalname).toLowerCase();
    if (!supportedAudioExtensions.has(extension)) {
      throw new Error('BGM 仅支持 .mp3、.wav、.m4a、.aac、.mp4 或 .ogg。');
    }

    await fs.mkdir(uploadsAudioDir, {recursive: true});
    const filename = safeAudioName(request.file.originalname);
    const outputPath = path.join(uploadsAudioDir, filename);

    await fs.writeFile(outputPath, request.file.buffer);
    audioOptionsCache = null;
    response.json({
      option: {
        label: request.file.originalname,
        path: `audio/uploads/${filename}`,
        builtin: false,
      },
      options: await readAudioOptions(),
    });
  } catch (error) {
    sendError(response, error);
  }
});

app.post('/api/parse-input', upload.single('file'), async (request, response) => {
  try {
    if (!request.file) {
      throw new Error('请上传 .json 或 .xlsx 文件。');
    }

    const input = await parseUniversityInputBuffer(
      request.file.buffer,
      request.file.originalname,
    );
    response.json({input});
  } catch (error) {
    sendError(response, error);
  }
});

app.post('/api/generate-script', async (request, response) => {
  try {
    const body = generateRequestSchema.parse(request.body);
    const input = parseUniversityInputJson(body.input);
    const script =
      body.mock === false
        ? await generateVideoScriptWithOpenAI(input, {model: body.model})
        : createLocalVideoScript(input);
    const outputPath = path.join(outputsDir, 'videoScript.latest.json');

    await writeJsonFile(outputPath, script);
    response.json({script, outputPath});
  } catch (error) {
    sendError(response, error);
  }
});

app.post('/api/render', async (request, response) => {
  let ownsRenderLock = false;

  try {
    if (activeRenderPromise) {
      throw withStatus('正在生成上一个 MP4，请等当前视频完成后再点渲染。', 409);
    }

    const body = renderRequestSchema.parse(request.body);
    const script = parseVideoScript(body.script);
    const filename = `university-info-${Date.now()}.mp4`;
    const outputLocation = path.join(outputsDir, filename);

    const startedAt = Date.now();
    activeRenderPromise = renderFastVideo({
      script,
      outputLocation,
      onProgress: (progress) => {
        if (progress.progress < 1 && progress.renderedFrames % 1 !== 0) {
          return;
        }

        console.log(
          `render progress ${Math.round(progress.progress * 100)}% ` +
            `rendered=${progress.renderedFrames} encoded=${progress.encodedFrames}`,
        );
      },
    });
    ownsRenderLock = true;
    await activeRenderPromise;
    activeRenderPromise = null;
    console.log(`render finished in ${Date.now() - startedAt}ms`);
    response.json({
      outputPath: outputLocation,
      downloadUrl: publicPath(`/renders/${filename}`),
    });
  } catch (error) {
    if (ownsRenderLock) {
      activeRenderPromise = null;
    }

    sendError(response, error);
  }
});

app.post('/api/save-video', async (request, response) => {
  try {
    const body = saveVideoRequestSchema.parse(request.body);
    const sourcePath = resolveRenderedVideoPath(body);

    await fs.access(sourcePath);
    const directory = await chooseFolderOnMac();
    const savedPath = path.join(directory, path.basename(sourcePath));

    await fs.copyFile(sourcePath, savedPath);
    response.json({savedPath});
  } catch (error) {
    sendError(response, error);
  }
});

app.use(express.static(distDir, {maxAge: 0}));

app.use(async (request, response, next) => {
  if (request.method !== 'GET' || request.path.startsWith('/api')) {
    next();
    return;
  }

  try {
    response.sendFile(path.join(distDir, 'index.html'));
  } catch (error) {
    next(error);
  }
});

app.listen(port, () => {
  console.log(`API server ready: http://localhost:${port}${basePath || ''}`);
  void warmupRenderer()
    .then(() => {
      console.log('Remotion bundle warmed');
    })
    .catch((error) => {
      console.error('Remotion bundle warmup failed', error);
    });
});
