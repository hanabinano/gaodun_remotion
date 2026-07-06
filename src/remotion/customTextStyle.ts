import type {CSSProperties} from 'react';

type CustomTextStyle = CSSProperties & {
  '--field-color'?: string;
  '--field-font-size'?: string;
};

export const getCustomTextStyle = (
  color?: string,
  fontSize?: number,
): CustomTextStyle => ({
  ...(color ? {'--field-color': color} : {}),
  ...(fontSize ? {'--field-font-size': `${fontSize}px`} : {}),
});

export const getCustomTextClass = (
  baseClassName: string,
  color?: string,
  fontSize?: number,
) =>
  [
    baseClassName,
    color ? 'has-custom-color' : '',
    fontSize ? 'has-custom-font-size' : '',
  ]
    .filter(Boolean)
    .join(' ');
