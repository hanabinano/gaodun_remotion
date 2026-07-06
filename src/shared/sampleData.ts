import type {UniversityInput, VideoScript} from './schemas';

export const sampleUniversityInput: UniversityInput = {
  templateId: 'redGoldScholarship',
  schoolName: '华南理工大学',
  shortName: '华南理工',
  year: 2025,
  totalRecommended: 1298,
  collegeList: [
    {name: '化工学院', count: 168},
    {name: '生物工程学院', count: 126},
    {name: '信息科学与工程学院', count: 122},
    {name: '机械与动力工程学院', count: 118},
    {name: '商学院', count: 112},
    {name: '材料科学与工程学院', count: 108},
    {name: '药学院', count: 91},
    {name: '外国语学院', count: 46},
  ],
  policyKeywords: ['推免名额', '夏令营', '预推免', '科研加分', '综合排名'],
  ctaText: '评论你的学院，领取保研政策白皮书和三年规划表',
  titleText: '华南理工大学\n研究生奖学金有哪些',
  ctaTitleText: '评论区留下你的 “学院”',
  footerText: '欢迎转发给有需要的人',
  scholarshipList: [
    {project: '国家助学金', amount: '6000元/年'},
    {project: '学业奖学金', amount: '6000元/年'},
    {project: '助研津贴', amount: '据学科标准'},
    {project: '助管助教', amount: '800元/月'},
    {project: '国家助学贷款', amount: '最高20000/年'},
    {project: '国家奖学金', amount: '20000元/人'},
    {project: '校长奖学金', amount: '20000元/人'},
  ],
  ctaItems: [
    {prefix: '领取 华南理工', keyword: '保研政策'},
    {prefix: '领取 华南理工', keyword: '保研白皮书'},
    {prefix: '领取 华南理工', keyword: '保研规划'},
  ],
};

export const sampleVideoScript: VideoScript = {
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
    footerText: '欢迎转发给有需要的人',
    backgroundPreset: 'redGoldImpact',
    backgroundMusic: 'audio/template-bgm.mp3',
    backgroundMusicVolume: 0.72,
  },
  durationSeconds: 6,
  pages: [
    {
      id: 'rank-1',
      type: 'rankList',
      title: '华南理工大学\n研究生奖学金有哪些',
      highlights: [
        {label: '资助项目', value: '资助金额', tone: 'accent'},
      ],
      items: [
        {label: '国家助学金', value: '6000元/年', emphasis: 'strong'},
        {label: '学业奖学金', value: '6000元/年', emphasis: 'strong'},
        {label: '助研津贴', value: '据学科标准', emphasis: 'strong'},
        {label: '助管助教', value: '800元/月', emphasis: 'strong'},
        {label: '国家助学贷款', value: '最高20000/年', emphasis: 'strong'},
        {label: '国家奖学金', value: '20000元/人', emphasis: 'strong'},
        {label: '校长奖学金', value: '20000元/人', emphasis: 'strong'},
      ],
      durationSeconds: 3,
      animation: {
        preset: 'fadeUpCard',
        transition: 'push',
        textEffect: 'bouncePop',
        itemTextEffect: 'fadeUp',
      },
    },
    {
      id: 'cta-1',
      type: 'cta',
      title: '评论区留下你的 “学院”',
      highlights: [{label: '领取', value: '政策白皮书', tone: 'accent'}],
      items: [
        {label: '领取 华南理工', value: '保研政策', emphasis: 'strong'},
        {label: '领取 华南理工', value: '保研白皮书', emphasis: 'strong'},
        {label: '领取 华南理工', value: '保研规划', emphasis: 'strong'},
      ],
      durationSeconds: 3,
      animation: {
        preset: 'pushZoom',
        transition: 'slide',
        textEffect: 'impactShake',
        itemTextEffect: 'slideLeft',
      },
    },
  ],
};
