import type { ThemeId } from './schema.js';

export interface StudioTheme {
  id: ThemeId;
  name: string;
  tagline: string;
  isDark: boolean;
  bg: string;
  surface: string;
  surfaceAlt: string;
  border: string;
  ink: string;
  muted: string;
  accent: string;
  accentSoft: string;
  accentInk: string;
  secondary: string;
  positive: string;
  gridColor: string;
  swatches: [string, string, string];
}

export const STUDIO_THEMES: Record<ThemeId, StudioTheme> = {
  'warm-cream': {
    id: 'warm-cream',
    name: 'Warm Cream',
    tagline: 'Editorial Alabaster & Obsidian',
    isDark: false,
    bg: '#FAF8F4',
    surface: '#FFFFFF',
    surfaceAlt: '#F2EFE9',
    border: '#E6E1D8',
    ink: '#111113',
    muted: '#635F59',
    accent: '#E04F33',
    accentSoft: '#FDECE8',
    accentInk: '#FAF8F4',
    secondary: '#2563EB',
    positive: '#15803D',
    gridColor: 'rgba(17, 17, 19, 0.055)',
    swatches: ['#FAF8F4', '#111113', '#E04F33'],
  },
  'swiss-paper': {
    id: 'swiss-paper',
    name: 'Swiss Paper',
    tagline: 'Crisp White, Crimson & Ink',
    isDark: false,
    bg: '#FFFFFF',
    surface: '#F7F7F5',
    surfaceAlt: '#EFEFEA',
    border: '#DCDCD6',
    ink: '#0A0A0C',
    muted: '#57575F',
    accent: '#D91E2A',
    accentSoft: '#FDE8EA',
    accentInk: '#FFFFFF',
    secondary: '#111113',
    positive: '#0F766E',
    gridColor: 'rgba(10, 10, 12, 0.06)',
    swatches: ['#FFFFFF', '#0A0A0C', '#D91E2A'],
  },
  'midnight-chalk': {
    id: 'midnight-chalk',
    name: 'Midnight Chalk',
    tagline: '3Blue1Brown Slate, Cyan & Gold',
    isDark: true,
    bg: '#0D131F',
    surface: '#141D2E',
    surfaceAlt: '#1B273D',
    border: '#273652',
    ink: '#F4F7FC',
    muted: '#94A3BD',
    accent: '#38BDF8',
    accentSoft: 'rgba(56, 189, 248, 0.16)',
    accentInk: '#09111B',
    secondary: '#F59E0B',
    positive: '#34D399',
    gridColor: 'rgba(148, 163, 189, 0.09)',
    swatches: ['#0D131F', '#38BDF8', '#F59E0B'],
  },
  'obsidian-studio': {
    id: 'obsidian-studio',
    name: 'Obsidian Studio',
    tagline: 'Keynote Monochrome & Titanium',
    isDark: true,
    bg: '#0B0B0D',
    surface: '#16161A',
    surfaceAlt: '#1F1F24',
    border: '#2C2C33',
    ink: '#F7F7F8',
    muted: '#9A9AA6',
    accent: '#F7F7F8',
    accentSoft: 'rgba(247, 247, 248, 0.12)',
    accentInk: '#0B0B0D',
    secondary: '#A1A1AA',
    positive: '#4ADE80',
    gridColor: 'rgba(255, 255, 255, 0.06)',
    swatches: ['#0B0B0D', '#F7F7F8', '#4ADE80'],
  },
};

export const THEME_LIST: StudioTheme[] = Object.values(STUDIO_THEMES);
