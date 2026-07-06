import {
  type TemplateId,
  type UniversityInput,
  type VideoScript,
  normalizeVideoScript,
} from '../shared/schemas';

const defaultSchoolName = '华南理工大学';
const defaultShortName = '华南理工';

const scholarshipRows: NonNullable<UniversityInput['scholarshipList']> = [
  {project: '国家助学金', amount: '6000元/年'},
  {project: '学业奖学金', amount: '6000元/年'},
  {project: '助研津贴', amount: '据学科标准'},
  {project: '助管助教', amount: '800元/月'},
  {project: '国家助学贷款', amount: '最高20000/年'},
  {project: '国家奖学金', amount: '20000元/人'},
  {project: '校长奖学金', amount: '20000元/人'},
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

const resolveSchoolNames = (input: UniversityInput) => {
  const schoolName = input.schoolName || defaultSchoolName;
  const rawShortName = input.shortName || schoolName;
  const shortName =
    rawShortName === defaultShortName && schoolName !== defaultSchoolName
      ? schoolName.replace(/大学$/, '')
      : rawShortName;
  const applyInputFields = (text: string) =>
    text
      .replace(/\{schoolName\}/g, schoolName)
      .replace(/\{shortName\}/g, shortName)
      .replace(/\{year\}/g, String(input.year))
      .replace(/\{totalRecommended\}/g, String(input.totalRecommended));

  return {schoolName, shortName, applyInputFields};
};

const isDefaultScholarshipTitle = (title?: string) =>
  !title || title === `${defaultSchoolName}\n研究生奖学金有哪些`;

const createRedGoldScholarshipScript = (input: UniversityInput): VideoScript => {
  const {schoolName, shortName, applyInputFields} = resolveSchoolNames(input);
  const normalizeTitle = () =>
    input.titleText && input.titleText !== `${defaultSchoolName}\n研究生奖学金有哪些`
      ? applyInputFields(input.titleText)
      : `${schoolName}\n研究生奖学金有哪些`;
  const normalizeCtaPrefix = (prefix?: string) =>
    prefix ? applyInputFields(prefix) : `领取 ${shortName}`;
  const rows =
    input.scholarshipList && input.scholarshipList.length > 0
      ? input.scholarshipList
      : scholarshipRows;
  const ctaItems =
    input.ctaItems && input.ctaItems.length > 0
      ? input.ctaItems
      : [
          {prefix: `领取 ${shortName}`, keyword: '保研政策'},
          {prefix: `领取 ${shortName}`, keyword: '保研白皮书'},
          {prefix: `领取 ${shortName}`, keyword: '保研规划'},
        ];

  return normalizeVideoScript({
    theme: {
      name: 'red-gold-impact-particles',
      templateId: 'redGoldScholarship',
      palette: {
        primary: '#A50000',
        secondary: '#FF2A10',
        accent: '#FFE200',
        background: '#350000',
        text: '#FFFFFF',
        muted: '#FFD6C2',
      },
      fontFamily:
        'Source Han Sans SC, Alibaba PuHuiTi, PingFang SC, Microsoft YaHei, sans-serif',
      footerText: input.footerText ?? '欢迎转发给有需要的人',
      footerTextColor: input.footerTextColor,
      footerTextFontSize: input.footerTextFontSize,
      backgroundPreset: input.backgroundPreset ?? 'redGoldImpact',
      backgroundMusic: input.backgroundMusic ?? 'audio/template-bgm.mp3',
      backgroundMusicVolume: input.backgroundMusicVolume ?? 0.72,
    },
    durationSeconds: 6,
    pages: [
      {
        id: 'scholarship-list',
        type: 'rankList',
        title: normalizeTitle(),
        titleColor: input.titleTextColor,
        titleFontSize: input.titleTextFontSize,
        highlights: [{label: '资助项目', value: '资助金额', tone: 'accent'}],
        items: rows.map((row) => ({
          label: row.project,
          value: row.amount,
          emphasis: 'strong' as const,
          labelColor: row.projectColor,
          valueColor: row.amountColor,
          labelFontSize: row.projectFontSize,
          valueFontSize: row.amountFontSize,
        })),
        durationSeconds: 3,
        animation: {
          preset: 'fadeUpCard',
          transition: 'push',
          textEffect: input.rankTextEffect ?? 'bouncePop',
          itemTextEffect: input.rankItemTextEffect ?? 'fadeUp',
        },
      },
      {
        id: 'comment-cta',
        type: 'cta',
        title: input.ctaTitleText ?? '评论区留下你的 “学院”',
        titleColor: input.ctaTitleTextColor,
        titleFontSize: input.ctaTitleTextFontSize,
        highlights: [{label: '领取', value: '政策白皮书', tone: 'accent'}],
        items: ctaItems.map((item) => ({
          label: normalizeCtaPrefix(item.prefix),
          value: item.keyword,
          emphasis: 'strong' as const,
          labelColor: item.prefixColor,
          valueColor: item.keywordColor,
          labelFontSize: item.prefixFontSize,
          valueFontSize: item.keywordFontSize,
        })),
        durationSeconds: 3,
        animation: {
          preset: 'pushZoom',
          transition: 'slide',
          textEffect: input.ctaTextEffect ?? 'impactShake',
          itemTextEffect: input.ctaItemTextEffect ?? 'slideLeft',
        },
      },
    ],
  });
};

const createRedRateRankingScript = (input: UniversityInput): VideoScript => {
  const {schoolName, shortName, applyInputFields} = resolveSchoolNames(input);
  const title = isDefaultScholarshipTitle(input.titleText)
    ? `${schoolName}\n保研率排名统计`
    : applyInputFields(input.titleText ?? `${schoolName}\n保研率排名统计`);
  const rows =
    input.rankingList && input.rankingList.length > 0
      ? input.rankingList
      : redRateRankingRows;
  const firstPageRows = rows.slice(0, 10);
  const secondPageRows = rows.slice(10, 20);
  const ctaItems =
    input.ctaItems && input.ctaItems.length > 0
      ? input.ctaItems
      : [
          {prefix: `领取 ${shortName}`, keyword: '保研政策'},
          {prefix: `领取 ${shortName}`, keyword: '保研白皮书'},
          {prefix: `领取 ${shortName}`, keyword: '保研规划'},
        ];
  const normalizeCtaPrefix = (prefix?: string) =>
    prefix ? applyInputFields(prefix) : `领取 ${shortName}`;

  const createRankPage = (
    pageRows: NonNullable<UniversityInput['rankingList']>,
    pageIndex: number,
  ): VideoScript['pages'][number] => ({
    id: `rate-ranking-${pageIndex + 1}`,
    type: 'rankList',
    title,
    titleColor: input.titleTextColor,
    titleFontSize: input.titleTextFontSize,
    highlights: [{label: '院校', value: '保研率', tone: 'accent'}],
    items: pageRows.map((row) => ({
      label: row.name,
      value: row.rate,
      emphasis: 'strong' as const,
      labelColor: row.nameColor,
      valueColor: row.rateColor,
      labelFontSize: row.nameFontSize,
      valueFontSize: row.rateFontSize,
    })),
    durationSeconds: 3,
    animation: {
      preset: 'fadeUpCard',
      transition: pageIndex === 0 ? 'fade' : 'slide',
          textEffect: input.rankTextEffect ?? 'bouncePop',
      itemTextEffect: input.rankItemTextEffect ?? 'fadeUp',
    },
  });

  return normalizeVideoScript({
    theme: {
      name: 'red-rate-ranking-reference',
      templateId: 'redRateRanking',
      palette: {
        primary: '#E12B18',
        secondary: '#FF5E43',
        accent: '#FFE500',
        background: '#D80E16',
        text: '#FFFFFF',
        muted: '#FFE8D8',
      },
      fontFamily:
        'Source Han Sans SC, Alibaba PuHuiTi, PingFang SC, Microsoft YaHei, sans-serif',
      footerText: input.footerText || undefined,
      footerTextColor: input.footerTextColor,
      footerTextFontSize: input.footerTextFontSize,
      backgroundPreset: 'redRateRanking',
      backgroundMusic: input.backgroundMusic ?? 'audio/template-spotlight-bgm.mp3',
      backgroundMusicVolume: input.backgroundMusicVolume ?? 0.76,
    },
    durationSeconds: 9,
    pages: [
      createRankPage(firstPageRows, 0),
      createRankPage(secondPageRows.length > 0 ? secondPageRows : firstPageRows, 1),
      {
        id: 'rate-ranking-cta',
        type: 'cta',
        title: input.ctaTitleText ?? '评论区留下你的 “学院”',
        titleColor: input.ctaTitleTextColor,
        titleFontSize: input.ctaTitleTextFontSize,
        highlights: [{label: '领取', value: '保研政策', tone: 'accent'}],
        items: ctaItems.map((item) => ({
          label: normalizeCtaPrefix(item.prefix),
          value: item.keyword,
          emphasis: 'strong' as const,
          labelColor: item.prefixColor,
          valueColor: item.keywordColor,
          labelFontSize: item.prefixFontSize,
          valueFontSize: item.keywordFontSize,
        })),
        durationSeconds: 3,
        animation: {
          preset: 'pushZoom',
          transition: 'slide',
          textEffect: input.ctaTextEffect ?? 'impactShake',
          itemTextEffect: input.ctaItemTextEffect ?? 'slideLeft',
        },
      },
    ],
  });
};

const createCampusRateRankingScript = (input: UniversityInput): VideoScript => {
  const {applyInputFields} = resolveSchoolNames(input);
  const title = isDefaultScholarshipTitle(input.titleText)
    ? `${input.year}届985大学保研率`
    : applyInputFields(input.titleText ?? `${input.year}届985大学保研率`);
  const rows =
    input.rankingList && input.rankingList.length > 0
      ? input.rankingList
      : campusRateRankingRows;
  const rowsPerPage = 15;
  const pages = Array.from(
    {length: Math.max(1, Math.ceil(rows.length / rowsPerPage))},
    (_, pageIndex) => rows.slice(pageIndex * rowsPerPage, (pageIndex + 1) * rowsPerPage),
  );
  const durationSeconds = pages.length * 3;

  return normalizeVideoScript({
    theme: {
      name: 'campus-gate-rate-ranking-reference',
      templateId: 'campusRateRanking',
      palette: {
        primary: '#F0442F',
        secondary: '#FF7A35',
        accent: '#FFE800',
        background: '#DCE8EF',
        text: '#FFFFFF',
        muted: '#EEF6FF',
      },
      fontFamily:
        'Source Han Sans SC, Alibaba PuHuiTi, PingFang SC, Microsoft YaHei, sans-serif',
      footerText: input.footerText || undefined,
      footerTextColor: input.footerTextColor,
      footerTextFontSize: input.footerTextFontSize,
      backgroundPreset: 'campusGateBlur',
      backgroundMusic: input.backgroundMusic ?? 'audio/template-handbook-bgm.mp3',
      backgroundMusicVolume: input.backgroundMusicVolume ?? 0.78,
    },
    durationSeconds,
    pages: pages.map((pageRows, pageIndex) => ({
        id: `campus-rate-ranking-${pageIndex + 1}`,
        type: 'rankList',
        title,
        titleColor: input.titleTextColor,
        titleFontSize: input.titleTextFontSize,
        highlights: [
          {label: '院校', value: '保研人数', tone: 'accent'},
          {label: '保研率', value: '保研率', tone: 'accent'},
        ],
        items: pageRows.map((row) => ({
          label: row.name,
          meta: row.count ?? '/',
          value: row.rate,
          emphasis: 'strong' as const,
          labelColor: row.nameColor,
          metaColor: row.countColor,
          valueColor: row.rateColor,
          labelFontSize: row.nameFontSize,
          metaFontSize: row.countFontSize,
          valueFontSize: row.rateFontSize,
        })),
        durationSeconds: 3,
        animation: {
          preset: 'fadeUpCard',
          transition: pageIndex === 0 ? 'fade' : 'slide',
          textEffect: input.rankTextEffect ?? 'slideLeft',
          itemTextEffect: input.rankItemTextEffect ?? 'fadeUp',
        },
      })),
  });
};

export const createLocalVideoScript = (input: UniversityInput): VideoScript => {
  const templateId: TemplateId = input.templateId ?? 'redGoldScholarship';

  if (templateId === 'redRateRanking') {
    return createRedRateRankingScript(input);
  }

  if (templateId === 'campusRateRanking') {
    return createCampusRateRankingScript(input);
  }

  return createRedGoldScholarshipScript(input);
};
