export type CliArgs = Record<string, string | boolean>;

export const parseCliArgs = (argv = process.argv.slice(2)): CliArgs => {
  const args: CliArgs = {};

  for (let index = 0; index < argv.length; index += 1) {
    const token = argv[index];

    if (!token.startsWith('--')) {
      continue;
    }

    const [rawKey, inlineValue] = token.slice(2).split('=', 2);
    const next = argv[index + 1];

    if (inlineValue !== undefined) {
      args[rawKey] = inlineValue;
    } else if (next && !next.startsWith('--')) {
      args[rawKey] = next;
      index += 1;
    } else {
      args[rawKey] = true;
    }
  }

  return args;
};

export const getStringArg = (
  args: CliArgs,
  key: string,
  fallback: string,
): string => {
  const value = args[key];
  return typeof value === 'string' ? value : fallback;
};

export const getBooleanArg = (args: CliArgs, key: string): boolean => {
  const value = args[key];
  return value === true || value === 'true' || value === '1';
};
