import fs from 'node:fs/promises';
import path from 'node:path';
import ExcelJS from 'exceljs';
import {type UniversityInput, universityInputSchema} from '../shared/schemas';

type CellValue = string | number | boolean | Date | null | undefined;
type RowRecord = Record<string, CellValue>;
type ParsedScholarshipItem = {
  project: string;
  amount: string;
  projectColor: string | undefined;
  amountColor: string | undefined;
  projectFontSize: number | undefined;
  amountFontSize: number | undefined;
};
type ParsedRankingItem = {
  name: string;
  count?: string;
  rate: string;
  nameColor: string | undefined;
  countColor: string | undefined;
  rateColor: string | undefined;
  nameFontSize: number | undefined;
  countFontSize: number | undefined;
  rateFontSize: number | undefined;
};
type ParsedCtaItem = {
  prefix?: string;
  keyword: string;
  prefixColor: string | undefined;
  keywordColor: string | undefined;
  prefixFontSize: number | undefined;
  keywordFontSize: number | undefined;
};

const aliasMap = {
  templateId: ['templateid', 'template', '模板', '模板类型', '模板名称'],
  schoolName: ['schoolname', '学校名', '学校名称', '高校名称', '高校'],
  shortName: ['shortname', '简称', '学校简称', '高校简称'],
  year: ['year', '年份', '年度'],
  totalRecommended: [
    'totalrecommended',
    '总保研人数',
    '总推免人数',
    '保研总人数',
    '推免总人数',
    '总人数',
  ],
  collegeName: ['collegename', 'college', '学院名称', '学院名', '学院'],
  collegeCount: ['collegecount', 'count', '学院人数', '推免人数', '保研人数', '人数'],
  policyKeywords: ['policykeywords', '政策关键词', '关键词', '政策重点'],
  ctaText: ['ctatext', '引导文案', '评论区引导', '评论引导', '引导页文案'],
  titleText: ['titletext', '标题', '首页标题', '奖学金标题'],
  titleTextColor: ['titletextcolor', '标题颜色', '标题字体颜色'],
  titleTextFontSize: ['titletextfontsize', '标题字号', '标题字体大小'],
  ctaTitleText: ['ctatitletext', '评论页标题', '引导页标题', 'cta标题'],
  ctaTitleTextColor: ['ctatitletextcolor', '评论页标题颜色', '评论标题颜色'],
  ctaTitleTextFontSize: ['ctatitletextfontsize', '评论页标题字号', '评论标题字号'],
  footerText: ['footertext', '底部文案', '转发提示'],
  footerTextColor: ['footertextcolor', '底部文案颜色', '底部提示颜色'],
  footerTextFontSize: ['footertextfontsize', '底部文案字号', '底部提示字号'],
  policyKeywordsColor: ['policykeywordscolor', '政策关键词颜色', '关键词颜色'],
  policyKeywordsFontSize: ['policykeywordsfontsize', '政策关键词字号', '关键词字号'],
  backgroundMusic: ['backgroundmusic', 'bgm', '背景音乐', '音乐', '音频路径'],
  backgroundMusicVolume: ['backgroundmusicvolume', 'bgmvolume', '音乐音量', 'bgm音量'],
  backgroundPreset: ['backgroundpreset', '背景效果', '背景动画', '动态背景'],
  rankTextEffect: ['ranktexteffect', '奖学金页文字动画', '奖学金标题动画', '标题动画'],
  rankItemTextEffect: [
    'rankitemtexteffect',
    '奖学金列表动画',
    '奖学金条目动画',
    '列表动画',
  ],
  ctaTextEffect: ['ctatexteffect', '评论页文字动画', '评论标题动画'],
  ctaItemTextEffect: ['ctaitemtexteffect', '评论条目动画', '领取文案动画'],
  scholarshipProject: ['scholarshipproject', 'project', '资助项目', '奖学金项目', '项目'],
  scholarshipProjectColor: ['scholarshipprojectcolor', '资助项目颜色', '项目颜色'],
  scholarshipProjectFontSize: ['scholarshipprojectfontsize', '资助项目字号', '项目字号'],
  scholarshipAmount: ['scholarshipamount', 'amount', '资助金额', '奖学金金额', '金额'],
  scholarshipAmountColor: ['scholarshipamountcolor', '资助金额颜色', '金额颜色'],
  scholarshipAmountFontSize: ['scholarshipamountfontsize', '资助金额字号', '金额字号'],
  rankingName: ['rankingname', 'rankname', '榜单院校', '院校', '学校', '大学'],
  rankingNameColor: ['rankingnamecolor', '院校颜色', '学校颜色', '大学颜色'],
  rankingNameFontSize: ['rankingnamefontsize', '院校字号', '学校字号', '大学字号'],
  rankingCount: ['rankingcount', '保研人数', '推免人数', '人数'],
  rankingCountColor: ['rankingcountcolor', '保研人数颜色', '人数颜色'],
  rankingCountFontSize: ['rankingcountfontsize', '保研数字号', '人数字号'],
  rankingRate: ['rankingrate', 'rate', '保研率', '推免率', '比例'],
  rankingRateColor: ['rankingratecolor', '保研率颜色', '比例颜色'],
  rankingRateFontSize: ['rankingratefontsize', '保研率字号', '比例字号'],
  ctaPrefix: ['ctaprefix', '领取前缀', '引导前缀'],
  ctaPrefixColor: ['ctaprefixcolor', '领取前缀颜色', '引导前缀颜色'],
  ctaPrefixFontSize: ['ctaprefixfontsize', '领取前缀字号', '引导前缀字号'],
  ctaKeyword: ['ctakeyword', '领取内容', '引导内容', 'cta内容'],
  ctaKeywordColor: ['ctakeywordcolor', '领取内容颜色', '引导内容颜色'],
  ctaKeywordFontSize: ['ctakeywordfontsize', '领取内容字号', '引导内容字号'],
} as const;

const normalizeHeader = (value: unknown) =>
  String(value ?? '')
    .trim()
    .replace(/\s+/g, '')
    .toLowerCase();

const cellToText = (value: CellValue): string => {
  if (value instanceof Date) {
    return String(value.getFullYear());
  }

  if (typeof value === 'number' || typeof value === 'boolean') {
    return String(value);
  }

  return String(value ?? '').trim();
};

const cellToNumber = (value: CellValue): number | undefined => {
  const raw = cellToText(value).replace(/[^\d.]/g, '');
  if (!raw) {
    return undefined;
  }

  const parsed = Number(raw);
  return Number.isFinite(parsed) ? parsed : undefined;
};

const pick = (
  record: RowRecord,
  aliases: readonly string[],
): CellValue | undefined => {
  const normalizedAliases = new Set(aliases.map(normalizeHeader));

  for (const [key, value] of Object.entries(record)) {
    if (normalizedAliases.has(normalizeHeader(key))) {
      return value;
    }
  }

  return undefined;
};

const firstDefined = (
  rows: RowRecord[],
  aliases: readonly string[],
): CellValue | undefined => {
  for (const row of rows) {
    const value = pick(row, aliases);
    if (cellToText(value)) {
      return value;
    }
  }

  return undefined;
};

const worksheetToRecords = (worksheet: ExcelJS.Worksheet): RowRecord[] => {
  const headerRow = worksheet.getRow(1);
  const headers = headerRow.values as ExcelJS.CellValue[];
  const records: RowRecord[] = [];

  for (let rowNumber = 2; rowNumber <= worksheet.rowCount; rowNumber += 1) {
    const row = worksheet.getRow(rowNumber);
    const record: RowRecord = {};

    headers.forEach((header, index) => {
      const headerText = cellToText(header as CellValue);
      if (!headerText) {
        return;
      }

      record[headerText] = row.getCell(index).value as CellValue;
    });

    if (Object.values(record).some((value) => cellToText(value))) {
      records.push(record);
    }
  }

  return records;
};

const parseExcelWorkbook = async (buffer: Buffer): Promise<UniversityInput> => {
  const workbook = new ExcelJS.Workbook();
  await workbook.xlsx.load(buffer as unknown as Parameters<typeof workbook.xlsx.load>[0]);

  const worksheet = workbook.worksheets[0];
  if (!worksheet) {
    throw new Error('Excel 文件中没有可读取的工作表。');
  }

  const rows = worksheetToRecords(worksheet);
  if (rows.length === 0) {
    throw new Error('Excel 文件没有数据行，请保留第一行为表头。');
  }

  const collegeList = rows
    .map((row) => {
      const name = cellToText(pick(row, aliasMap.collegeName));
      const count = cellToNumber(pick(row, aliasMap.collegeCount));

      if (!name || count === undefined) {
        return null;
      }

      return {name, count};
    })
    .filter((item): item is {name: string; count: number} => item !== null);

  const scholarshipList = rows
    .map((row) => {
      const project = cellToText(pick(row, aliasMap.scholarshipProject));
      const amount = cellToText(pick(row, aliasMap.scholarshipAmount));
      const projectColor = cellToText(pick(row, aliasMap.scholarshipProjectColor));
      const amountColor = cellToText(pick(row, aliasMap.scholarshipAmountColor));
      const projectFontSize = cellToNumber(
        pick(row, aliasMap.scholarshipProjectFontSize),
      );
      const amountFontSize = cellToNumber(
        pick(row, aliasMap.scholarshipAmountFontSize),
      );

      if (!project || !amount) {
        return null;
      }

      return {
        project,
        amount,
        projectColor: projectColor || undefined,
        amountColor: amountColor || undefined,
        projectFontSize,
        amountFontSize,
      };
    })
    .filter((item): item is ParsedScholarshipItem => item !== null);

  const rankingList = rows
    .map((row) => {
      const name = cellToText(pick(row, aliasMap.rankingName));
      const count = cellToText(pick(row, aliasMap.rankingCount));
      const rate = cellToText(pick(row, aliasMap.rankingRate));
      const nameColor = cellToText(pick(row, aliasMap.rankingNameColor));
      const countColor = cellToText(pick(row, aliasMap.rankingCountColor));
      const rateColor = cellToText(pick(row, aliasMap.rankingRateColor));
      const nameFontSize = cellToNumber(pick(row, aliasMap.rankingNameFontSize));
      const countFontSize = cellToNumber(pick(row, aliasMap.rankingCountFontSize));
      const rateFontSize = cellToNumber(pick(row, aliasMap.rankingRateFontSize));

      if (!name || !rate) {
        return null;
      }

      return {
        name,
        ...(count ? {count} : {}),
        rate,
        nameColor: nameColor || undefined,
        countColor: countColor || undefined,
        rateColor: rateColor || undefined,
        nameFontSize,
        countFontSize,
        rateFontSize,
      };
    })
    .filter((item): item is ParsedRankingItem => item !== null);

  const ctaItems = rows
    .map((row) => {
      const keyword = cellToText(pick(row, aliasMap.ctaKeyword));
      const prefix = cellToText(pick(row, aliasMap.ctaPrefix));
      const prefixColor = cellToText(pick(row, aliasMap.ctaPrefixColor));
      const keywordColor = cellToText(pick(row, aliasMap.ctaKeywordColor));
      const prefixFontSize = cellToNumber(pick(row, aliasMap.ctaPrefixFontSize));
      const keywordFontSize = cellToNumber(pick(row, aliasMap.ctaKeywordFontSize));

      if (!keyword) {
        return null;
      }

      return {
        ...(prefix ? {prefix} : {}),
        keyword,
        prefixColor: prefixColor || undefined,
        keywordColor: keywordColor || undefined,
        prefixFontSize,
        keywordFontSize,
      };
    })
    .filter((item): item is ParsedCtaItem => item !== null);

  const input = {
    templateId: cellToText(firstDefined(rows, aliasMap.templateId)) || undefined,
    schoolName: cellToText(firstDefined(rows, aliasMap.schoolName)),
    shortName: cellToText(firstDefined(rows, aliasMap.shortName)) || undefined,
    year: cellToText(firstDefined(rows, aliasMap.year)),
    totalRecommended: cellToNumber(firstDefined(rows, aliasMap.totalRecommended)),
    collegeList,
    policyKeywords: cellToText(firstDefined(rows, aliasMap.policyKeywords)),
    ctaText: cellToText(firstDefined(rows, aliasMap.ctaText)),
    titleText: cellToText(firstDefined(rows, aliasMap.titleText)) || undefined,
    titleTextColor: cellToText(firstDefined(rows, aliasMap.titleTextColor)) || undefined,
    titleTextFontSize: cellToNumber(firstDefined(rows, aliasMap.titleTextFontSize)),
    ctaTitleText: cellToText(firstDefined(rows, aliasMap.ctaTitleText)) || undefined,
    ctaTitleTextColor:
      cellToText(firstDefined(rows, aliasMap.ctaTitleTextColor)) || undefined,
    ctaTitleTextFontSize: cellToNumber(
      firstDefined(rows, aliasMap.ctaTitleTextFontSize),
    ),
    footerText: cellToText(firstDefined(rows, aliasMap.footerText)) || undefined,
    footerTextColor: cellToText(firstDefined(rows, aliasMap.footerTextColor)) || undefined,
    footerTextFontSize: cellToNumber(firstDefined(rows, aliasMap.footerTextFontSize)),
    policyKeywordsColor:
      cellToText(firstDefined(rows, aliasMap.policyKeywordsColor)) || undefined,
    policyKeywordsFontSize: cellToNumber(
      firstDefined(rows, aliasMap.policyKeywordsFontSize),
    ),
    backgroundMusic:
      cellToText(firstDefined(rows, aliasMap.backgroundMusic)) || undefined,
    backgroundMusicVolume: cellToNumber(
      firstDefined(rows, aliasMap.backgroundMusicVolume),
    ),
    backgroundPreset: cellToText(firstDefined(rows, aliasMap.backgroundPreset)) || undefined,
    rankTextEffect: cellToText(firstDefined(rows, aliasMap.rankTextEffect)) || undefined,
    rankItemTextEffect:
      cellToText(firstDefined(rows, aliasMap.rankItemTextEffect)) || undefined,
    ctaTextEffect: cellToText(firstDefined(rows, aliasMap.ctaTextEffect)) || undefined,
    ctaItemTextEffect: cellToText(firstDefined(rows, aliasMap.ctaItemTextEffect)) || undefined,
    scholarshipList: scholarshipList.length > 0 ? scholarshipList : undefined,
    rankingList: rankingList.length > 0 ? rankingList : undefined,
    ctaItems: ctaItems.length > 0 ? ctaItems : undefined,
  };

  return universityInputSchema.parse(input);
};

export const parseUniversityInputJson = (value: unknown): UniversityInput =>
  universityInputSchema.parse(value);

export const parseUniversityInputBuffer = async (
  buffer: Buffer,
  filename: string,
): Promise<UniversityInput> => {
  const extension = path.extname(filename).toLowerCase();

  if (extension === '.json') {
    return parseUniversityInputJson(JSON.parse(buffer.toString('utf8')));
  }

  if (extension === '.xlsx') {
    return parseExcelWorkbook(buffer);
  }

  throw new Error('仅支持 .json 或 .xlsx 输入文件。');
};

export const loadUniversityInput = async (
  filePath: string,
): Promise<UniversityInput> => {
  const buffer = await fs.readFile(filePath);
  return parseUniversityInputBuffer(buffer, filePath);
};
