import type {VideoScript} from '../shared/schemas';

export const VIDEO_WIDTH = 1080;
export const VIDEO_HEIGHT = 1920;
export const FPS = 30;

export const getPageDurationFrames = (durationSeconds: number, fps = FPS) =>
  Math.max(1, Math.round(durationSeconds * fps));

export const getScriptDurationFrames = (script: VideoScript, fps = FPS) =>
  script.pages.reduce(
    (total, page) => total + getPageDurationFrames(page.durationSeconds, fps),
    0,
  );
