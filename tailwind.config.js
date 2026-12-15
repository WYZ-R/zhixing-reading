/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        paper: '#F6F3EC',
        card: '#FFFDF9',
        line: '#E7E1D6',
        ink: {
          DEFAULT: '#24221F',
          secondary: '#6E6960',
          muted: '#A09A8E',
        },
        see: {
          bg: '#EAF0F4',
          text: '#3F627A',
          border: '#D5E1EA',
        },
        analyze: {
          bg: '#F5ECE6',
          text: '#9B5B3B',
          border: '#E7D6CA',
        },
        act: {
          bg: '#EAF2EC',
          text: '#3E6B52',
          border: '#D1E3D6',
        },
      },
      fontFamily: {
        sans: [
          'PingFang SC',
          'Noto Sans SC',
          '-apple-system',
          'BlinkMacSystemFont',
          'Hiragino Sans GB',
          'Microsoft YaHei',
          'system-ui',
          'sans-serif',
        ],
        serif: [
          'Noto Serif SC',
          'Songti SC',
          'STSong',
          'Source Han Serif SC',
          'Georgia',
          'serif',
        ],
      },
      boxShadow: {
        card: '0 1px 2px rgba(36, 34, 31, 0.04), 0 4px 12px rgba(36, 34, 31, 0.025)',
        'card-lifted': '0 2px 6px rgba(36, 34, 31, 0.05), 0 10px 24px rgba(36, 34, 31, 0.045)',
      },
    },
  },
  plugins: [],
};
