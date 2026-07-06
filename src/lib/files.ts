import fs from 'node:fs/promises';
import path from 'node:path';

export const ensureDirForFile = async (filePath: string) => {
  await fs.mkdir(path.dirname(filePath), {recursive: true});
};

export const readJsonFile = async <T>(filePath: string): Promise<T> => {
  const raw = await fs.readFile(filePath, 'utf8');
  return JSON.parse(raw) as T;
};

export const writeJsonFile = async (filePath: string, value: unknown) => {
  await ensureDirForFile(filePath);
  await fs.writeFile(filePath, `${JSON.stringify(value, null, 2)}\n`, 'utf8');
};

export const fileExists = async (filePath: string) => {
  try {
    await fs.access(filePath);
    return true;
  } catch {
    return false;
  }
};
