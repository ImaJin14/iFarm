/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      // iFarm app palette, from the redesign.
      colors: {
        forest: { DEFAULT: '#1F4D3A', soft: '#E6F2EA', mist: '#CFE3D7', bar: '#A9C7B6' },
        harvest: { DEFAULT: '#E8A33D', soft: '#FDF1DC', ink: '#7A4E0E', deep: '#8A5A12' },
        ink: { DEFAULT: '#1B1F1C', muted: '#5B635E', faint: '#8A918C' },
        paper: '#F6F4EE',
        line: { DEFAULT: '#E4E0D6', soft: '#EFECE4', strong: '#B9B4A6' },
        leaf: '#2E7D4F',
        alarm: { DEFAULT: '#B3261E', soft: '#FBE9E7', ink: '#8C1D17' },
        sky: { soft: '#EAF1F8', ink: '#23406B' },
      },
      fontFamily: {
        app: ['Inter', 'system-ui', 'sans-serif'],
        display: ['"Space Grotesk"', 'Inter', 'sans-serif'],
      },
    },
  },
  plugins: [],
};
