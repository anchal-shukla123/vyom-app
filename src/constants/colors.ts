export const Colors = {
  // ── Brand ────────────────────────────────────────────────────────────────────
  primary:       '#FF4D6D',
  primaryHover:  '#E8344F',
  primaryLight:  '#FF8FA3',
   primaryDark:  '#C9173A',
  primaryBg:     '#FFF0F3',
  primaryBorder: '#FFD6DE',

  // ── Dark ─────────────────────────────────────────────────────────────────────
  ink:           '#0F0F1A',
  inkMid:        '#2D2D3A',
  inkLight:      '#5A5A72',

  // ── Neutrals ──────────────────────────────────────────────────────────────────
  gray50:        '#FAFAF8',     // page background
  gray100:       '#F4F3F0',
  gray200:       '#E9E8E4',
  gray300:       '#D4D3CE',
  gray400:       '#A8A79F',
  gray500:       '#7A796F',

  // ── Semantic ──────────────────────────────────────────────────────────────────
  error:         '#DC2626',
  errorBg:       '#FEF2F2',
  errorBorder:   '#FECACA',
  success:       '#16A34A',
  successBg:     '#F0FDF4',
  successBorder: '#BBF7D0',
  warning:       '#D97706',
  warningBg:     '#FFFBEB',

  // ── Surface ───────────────────────────────────────────────────────────────────
  white:         '#FFFFFF',
  surface:       '#FFFFFF',
  surfaceRaised: '#FFFFFF',

  // ── Text ──────────────────────────────────────────────────────────────────────
  textPrimary:   '#0F0F1A',
  textSecondary: '#5A5A72',
  textTertiary:  '#A8A79F',
  textDisabled:  '#D4D3CE',
  textOnPrimary: '#FFFFFF',
  

  // ── Secondary ─────────────────────────────────────────────────────────────────
  purple:        '#7B61FF',
  purpleBg:      '#F5F3FF',
  green:         '#22A06B',
  greenBg:       '#F0FDF4',
  amber:         '#FF8C00',
  amberBg:       '#FFF8F0',
  blue:          '#0EA5E9',
  blueBg:        '#F0F9FF',

  // ── Neutrals ──────────────────────────────────────────────────────────────────
  dark:          '#1A1A1A',
  mid:           '#555555',
  gray:          '#888888',
  lightGray:     '#F5F5F5',
  border:        '#E8E8E8',
  offWhite:      '#FAFAFA',

} as const;

export type ColorKey = keyof typeof Colors;


