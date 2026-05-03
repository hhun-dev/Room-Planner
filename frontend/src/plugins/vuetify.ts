import { createVuetify } from 'vuetify'
import { aliases, mdi } from 'vuetify/iconsets/mdi'

// Black~Silver 단색 다크 테마. 위계는 색이 아닌 밝기로 표현.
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
          primary: '#E5E7EB',
          'primary-darken-1': '#D1D5DB',
          secondary: '#9CA3AF',
          success: '#A1A1AA',
          warning: '#D4D4D8',
          error: '#FCA5A5',
          info: '#9CA3AF',
          'on-background': '#F4F4F5',
          'on-surface': '#F4F4F5',
          'on-primary': '#0A0A0B',
          'on-error': '#0A0A0B',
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
