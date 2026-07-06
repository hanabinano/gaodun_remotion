export type LocalFontConfig = {
  family: string;
  file: string;
  format: 'opentype' | 'truetype';
  weight: string;
  enabled: boolean;
};

export const localFonts: LocalFontConfig[] = [
  {
    family: 'Source Han Sans SC',
    file: 'fonts/SourceHanSansSC-Bold.otf',
    format: 'opentype',
    weight: '700 900',
    enabled: false,
  },
  {
    family: 'Alibaba PuHuiTi',
    file: 'fonts/AlibabaPuHuiTi-3-75-SemiBold.ttf',
    format: 'truetype',
    weight: '600 900',
    enabled: false,
  },
  {
    family: 'ZCOOL KuaiLe',
    file: 'fonts/ZCOOLKuaiLe-Regular.ttf',
    format: 'truetype',
    weight: '400',
    enabled: false,
  },
];
