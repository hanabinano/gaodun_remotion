import {execFile} from 'node:child_process';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import {promisify} from 'node:util';
import {bundle} from '@remotion/bundler';
import {renderMedia, renderStill, selectComposition} from '@remotion/renderer';
import {type VideoScript, parseVideoScript} from '../shared/schemas';
import {ensureDirForFile} from './files';
import {FPS, getPageDurationFrames} from '../remotion/timing';

const defaultEntryPoint = path.resolve(process.cwd(), 'src/remotion/index.tsx');
const renderConcurrency = Number(process.env.REMOTION_RENDER_CONCURRENCY ?? 2);
const renderJpegQuality = Number(process.env.REMOTION_JPEG_QUALITY ?? 82);
const renderCrf = Number(process.env.REMOTION_CRF ?? 28);
const execFileAsync = promisify(execFile);
let bundleCache:
  | {
      entryPoint: string;
      promise: Promise<string>;
    }
  | null = null;

export type RenderVideoOptions = {
  compositionId?: string;
  entryPoint?: string;
  outputLocation: string;
  script: VideoScript;
  onProgress?: (progress: {
    encodedFrames: number;
    progress: number;
    renderedFrames: number;
    renderEstimatedTime: number;
  }) => void;
};

const getFfmpegBinary = async () => {
  const remotionModulesDir = path.resolve(process.cwd(), 'node_modules/@remotion');
  const packageNames = await fs.readdir(remotionModulesDir).catch(() => []);
  const candidate = packageNames
    .filter((name) => name.startsWith('compositor-'))
    .map((name) => path.join(remotionModulesDir, name, 'ffmpeg'))[0];

  if (candidate) {
    try {
      await fs.access(candidate);
      return candidate;
    } catch {
      // Fall back to system ffmpeg below.
    }
  }

  return 'ffmpeg';
};

const resolvePublicAssetPath = (assetPath: string | undefined) => {
  if (!assetPath || /^https?:\/\//.test(assetPath) || path.isAbsolute(assetPath)) {
    return undefined;
  }

  return path.resolve(process.cwd(), 'public', assetPath);
};

const getServeUrl = (entryPoint: string) => {
  if (!bundleCache || bundleCache.entryPoint !== entryPoint) {
    const promise = bundle({entryPoint}).catch((error) => {
      if (bundleCache?.promise === promise) {
        bundleCache = null;
      }

      throw error;
    });

    bundleCache = {entryPoint, promise};
  }

  return bundleCache.promise;
};

export const warmupRenderer = async (
  entryPoint = defaultEntryPoint,
): Promise<string> => getServeUrl(entryPoint);

export const renderFastVideo = async ({
  compositionId = 'UniversityInfo',
  entryPoint = defaultEntryPoint,
  onProgress,
  outputLocation,
  script,
}: RenderVideoOptions) => {
  const inputProps = parseVideoScript(script);
  const serveUrl = await getServeUrl(entryPoint);
  const composition = await selectComposition({
    serveUrl,
    id: compositionId,
    inputProps,
  });
  const tempDir = await fs.mkdtemp(path.join(os.tmpdir(), 'remotion-fast-'));
  const totalPages = inputProps.pages.length;

  await ensureDirForFile(outputLocation);

  try {
    let cursor = 0;
    const stills: Array<{durationSeconds: number; path: string}> = [];

    for (const [index, page] of inputProps.pages.entries()) {
      const durationInFrames = getPageDurationFrames(page.durationSeconds, FPS);
      const frame = cursor + Math.max(1, Math.floor(durationInFrames * 0.45));
      const stillPath = path.join(
        tempDir,
        `page-${String(index + 1).padStart(2, '0')}.jpg`,
      );

      await renderStill({
        composition,
        serveUrl,
        inputProps,
        frame,
        output: stillPath,
        imageFormat: 'jpeg',
        jpegQuality: 88,
        logLevel: 'error',
        overwrite: true,
      });

      stills.push({durationSeconds: page.durationSeconds, path: stillPath});
      cursor += durationInFrames;
      onProgress?.({
        encodedFrames: 0,
        progress: (index + 1) / (totalPages + 1),
        renderedFrames: index + 1,
        renderEstimatedTime: 0,
      });
    }

    const ffmpeg = await getFfmpegBinary();
    const backgroundMusic = inputProps.theme.backgroundMusic?.replace(
      'audio/template-bgm.mp4',
      'audio/template-bgm.mp3',
    );
    const audioPath = resolvePublicAssetPath(backgroundMusic);
    const hasAudio = audioPath
      ? await fs
          .access(audioPath)
          .then(() => true)
          .catch(() => false)
      : false;
    const durationSeconds = inputProps.pages.reduce(
      (total, page) => total + page.durationSeconds,
      0,
    );
    const args = ['-y'];

    for (const still of stills) {
      args.push('-loop', '1', '-t', still.durationSeconds.toFixed(3), '-i', still.path);
    }

    if (hasAudio && audioPath) {
      args.push('-stream_loop', '-1', '-i', audioPath);
    }

    const scaledStreams = stills.map(
      (_still, index) =>
        `[${index}:v]scale=1080:1920:flags=lanczos,format=yuv420p[v${index}]`,
    );
    const videoFilter =
      stills.length === 1
        ? `${scaledStreams[0]};[v0]format=yuv420p[v]`
        : `${scaledStreams.join(';')};${stills
            .map((_still, index) => `[v${index}]`)
            .join('')}concat=n=${stills.length}:v=1:a=0,format=yuv420p[v]`;

    args.push(
      '-t',
      durationSeconds.toFixed(3),
      '-filter_complex',
      videoFilter,
      '-map',
      '[v]',
      '-r',
      String(FPS),
      '-c:v',
      'libx264',
      '-preset',
      'ultrafast',
      '-crf',
      '24',
      '-pix_fmt',
      'yuv420p',
      '-movflags',
      '+faststart',
    );

    if (hasAudio) {
      args.push(
        '-map',
        `${stills.length}:a:0`,
        '-af',
        `volume=${inputProps.theme.backgroundMusicVolume ?? 0.72}`,
        '-c:a',
        'aac',
        '-b:a',
        '160k',
        '-shortest',
      );
    }

    args.push(outputLocation);
    const ffmpegDir = path.dirname(ffmpeg);
    await execFileAsync(ffmpeg, args, {
      cwd: ffmpegDir,
      env: {
        ...process.env,
        DYLD_LIBRARY_PATH: [
          ffmpegDir,
          process.env.DYLD_LIBRARY_PATH,
        ]
          .filter(Boolean)
          .join(path.delimiter),
        LD_LIBRARY_PATH: [ffmpegDir, process.env.LD_LIBRARY_PATH]
          .filter(Boolean)
          .join(path.delimiter),
      },
      maxBuffer: 10 * 1024 * 1024,
    });
    onProgress?.({
      encodedFrames: Math.round(durationSeconds * FPS),
      progress: 1,
      renderedFrames: totalPages,
      renderEstimatedTime: 0,
    });

    return outputLocation;
  } finally {
    await fs.rm(tempDir, {force: true, recursive: true});
  }
};

export const renderVideo = async ({
  compositionId = 'UniversityInfo',
  entryPoint = defaultEntryPoint,
  onProgress,
  outputLocation,
  script,
}: RenderVideoOptions) => {
  const inputProps = parseVideoScript(script);
  await ensureDirForFile(outputLocation);

  const serveUrl = await getServeUrl(entryPoint);

  const composition = await selectComposition({
    serveUrl,
    id: compositionId,
    inputProps,
  });

  await renderMedia({
    composition,
    serveUrl,
    codec: 'h264',
    concurrency: renderConcurrency,
    crf: renderCrf,
    hardwareAcceleration: 'if-possible',
    imageFormat: 'jpeg',
    jpegQuality: renderJpegQuality,
    pixelFormat: 'yuv420p',
    outputLocation,
    inputProps,
    logLevel: 'error',
    onProgress,
    x264Preset: 'ultrafast',
  });

  return outputLocation;
};
