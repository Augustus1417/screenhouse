export default {
  theme: {
    extend: {
      colors: {
        cinema: {
          background: '#101011',
          surface: '#1b1b1d',
          raised: '#242426',
          border: '#303033',
          accent: '#e7b54a',
        },
      },
      fontFamily: {
        body: ['Inter', 'sans-serif'],
        display: ['Oswald', 'sans-serif'],
      },
      borderRadius: {
        xl: '0.75rem',
        '2xl': '1rem',
        '3xl': '1.5rem',
      },
      boxShadow: {
        clay: '10px 10px 22px rgba(0,0,0,0.55), -6px -6px 16px rgba(255,255,255,0.035), inset 2px 2px 4px rgba(255,255,255,0.07), inset -3px -3px 6px rgba(0,0,0,0.4)',
        'clay-sm': '5px 5px 12px rgba(0,0,0,0.5), -3px -3px 8px rgba(255,255,255,0.03), inset 1px 1px 2px rgba(255,255,255,0.06), inset -2px -2px 4px rgba(0,0,0,0.4)',
        'clay-pressed': 'inset 5px 5px 12px rgba(0,0,0,0.5), inset -3px -3px 8px rgba(255,255,255,0.035)',
      },
    },
  },
}
