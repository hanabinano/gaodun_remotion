import 'dotenv/config';
import path from 'node:path';
import {parseCliArgs, getBooleanArg, getStringArg} from '../lib/cliArgs';
import {writeJsonFile} from '../lib/files';
import {loadUniversityInput} from '../lib/inputParser';
import {createLocalVideoScript} from '../lib/localScript';
import {generateVideoScriptWithOpenAI} from '../lib/openaiScript';

const main = async () => {
  const args = parseCliArgs();
  const inputPath = path.resolve(
    process.cwd(),
    getStringArg(args, 'input', 'examples/university.json'),
  );
  const outputPath = path.resolve(
    process.cwd(),
    getStringArg(args, 'output', 'outputs/videoScript.json'),
  );
  const model = getStringArg(args, 'model', process.env.OPENAI_MODEL ?? 'gpt-4.1-mini');
  const useOpenAI =
    getBooleanArg(args, 'openai') ||
    (process.env.USE_OPENAI === 'true' && !getBooleanArg(args, 'mock'));

  const input = await loadUniversityInput(inputPath);
  const script = useOpenAI
    ? await generateVideoScriptWithOpenAI(input, {model})
    : createLocalVideoScript(input);

  await writeJsonFile(outputPath, script);
  console.log(`videoScript 已生成：${outputPath}`);

  if (!useOpenAI) {
    console.log('当前使用本地手动模板，本次没有调用 OpenAI API。');
  }
};

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
