import {staticFile} from 'remotion';
import {localFonts} from './fontConfig';

export const FontFaceStyles = () => (
  <style>
    {localFonts
      .filter((font) => font.enabled)
      .map(
        (font) => `
@font-face {
  font-family: '${font.family}';
  src: url('${staticFile(font.file)}') format('${font.format}');
  font-weight: ${font.weight};
  font-style: normal;
  font-display: swap;
}`,
      )
      .join('\n')}
  </style>
);
