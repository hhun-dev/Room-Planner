import { createVuetify } from 'vuetify'
import { aliases, mdi } from 'vuetify/iconsets/mdi'

// 다크 무드 위에 Material 3 의미 색상 위계를 얹은 테마.
// 배경/표면은 Black~Silver 단계로 깊이감을 주고, primary(Teal)·info(Sky)·success(Green)·warning(Amber)·error(Red) 는
// 각자 다른 hue 로 분리해 위계와 시인성을 시각적으로 구분한다.
export const vuetify = createVuetify({
  theme: {
    defaultTheme: 'roomPlannerDark',
    themes: {
      roomPlannerDark: {
        dark: true,
        colors: {
          background: '#0A0A0B',
          surface: '#111114',
          'surface-bright': '#17171A',
          'surface-variant': '#1F1F23',
          'surface-light': '#27272A',
          primary: '#14B8A6',
          'primary-darken-1': '#0F766E',
          secondary: '#64748B',
          success: '#22C55E',
          warning: '#F59E0B',
          error: '#EF4444',
          info: '#38BDF8',
          'on-background': '#F4F4F5',
          'on-surface': '#F4F4F5',
          'on-primary': '#04221F',
          'on-error': '#FFFFFF',
        },
        variables: {
          'border-color': '#27272A',
          'high-emphasis-opacity': 0.96,
          'medium-emphasis-opacity': 0.68,
          'disabled-opacity': 0.36,
        },
      },
    },
  },
  display: {
    mobileBreakpoint: 'md',
    thresholds: { xs: 0, sm: 600, md: 960, lg: 1264, xl: 1904, xxl: 2560 },
  },
  defaults: {
    VBtn: { variant: 'flat', class: 'text-none', rounded: 'md' },
    VCard: { rounded: 'lg', border: 'thin' },
    VTextField: { variant: 'outlined', density: 'comfortable', color: 'primary' },
    VTextarea: { variant: 'outlined', density: 'comfortable' },
    VSelect: { variant: 'outlined', density: 'comfortable' },
    VChip: { variant: 'tonal', density: 'comfortable' },
    VNavigationDrawer: { color: 'surface', border: 'thin' },
    VAlert: { variant: 'tonal', border: 'start' },
  },
  icons: {
    defaultSet: 'mdi',
    aliases,
    sets: { mdi },
  },
})
