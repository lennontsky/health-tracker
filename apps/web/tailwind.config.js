/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        mood: {
          crisis: '#7f1d1d',
          severe: '#b91c1c',
          moderate: '#ea580c',
          mild: '#f59e0b',
          neutral: '#64748b',
          light: '#22c55e',
          energized: '#16a34a',
          hypomania: '#0ea5e9',
          euphoric: '#6366f1',
          mania: '#9333ea',
        },
      },
    },
  },
  plugins: [],
};
