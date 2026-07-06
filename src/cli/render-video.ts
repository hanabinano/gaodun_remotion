import path from 'node:path';
import {parseCliArgs, getStringArg} from '../lib/cliArgs';
import {fileExists, readJsonFile} from '../lib/files';
import {renderVideo} from '../lib/render';
import {parseVideoScript} from '../shared/schemas';

const main = async () => {
  const args = parseCliArgs();
  const scriptPath = path.resolve(
    process.cwd(),
    getStringArg(args, 'script', 'outputs/videoScript.json'),
  );
  const outputLocation = path.resolve(
    process.cwd(),
    getStringArg(args, 'output', 'outputs/university-info.mp4'),
  );

  if (!(await fileExists(scriptPath))) {
    throw new Error(
      `找不到脚本文件：${scriptPath}\n请先运行 npm run generate-script，或使用 npm run render:sample 渲染示例脚本。`,
    );
  }

  const script = parseVideoScript(await readJsonFile(scriptPath));
  await renderVideo({script, outputLocation});
  console.log(`视频已输出：${outputLocation}`);
};

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
