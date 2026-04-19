import { createVuetify } from 'vuetify'
import { aliases, mdi } from 'vuetify/iconsets/mdi'

// 다크 단일 테마 — GitHub Dark 계열 + 보라 primary. 플랜 §11.
export const vuetify = createVuetify({
  theme: {
    defaultTheme: 'roomPlannerDark',
    themes: {
      roomPlannerDark: {
        dark: true,
        colors: {
          background: '#0E1116',
          surface: '#161B22',
          'surface-bright': '#1E242D',
          'surface-variant': '#2A313C',
          primary: '#7B5CFF',
          'primary-darken-1': '#5C3EF0',
          secondary: '#8CA0B8',
          success: '#3FB950',
          warning: '#D29922',
          error: '#F85149',
          info: '#58A6FF',
          'on-background': '#E6EDF3',
          'on-surface': '#E6EDF3',
          'on-primary': '#FFFFFF',
        },
        variables: {
          'border-color': '#30363D',
          'high-emphasis-opacity': 0.95,
          'medium-emphasis-opacity': 0.72,
          'disabled-opacity': 0.38,
        },
      },
    },
  },
  display: {
    mobileBreakpoint: 'md',
    thresholds: { xs: 0, sm: 600, md: 960, lg: 1264, xl: 1904, xxl: 2560 },
  },
  defaults: {
    VBtn: { variant: 'flat', class: 'text-none' },
    VCard: { rounded: 'lg' },
    VTextField: { variant: 'outlined', density: 'comfortable' },
    VSelect: { variant: 'outlined', density: 'comfortable' },
    VTextarea: { variant: 'outlined', density: 'comfortable' },
  },
  icons: {
    defaultSet: 'mdi',
    aliases,
    sets: { mdi },
  },
})
