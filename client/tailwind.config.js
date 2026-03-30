/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        primary: '#FFB200',
        accent: '#4F7CFF',
        surface: '#0F163A',
        slateink: '#FFFFFF',
        background: '#070B28',
        gradientStart: '#FFB200',
        gradientMidWarm: '#FF5E62',
        gradientMidCool: '#8E54E9',
        gradientEnd: '#4F7CFF',
      },
      fontFamily: {
        heading: ['"Baloo 2"', 'cursive'],
        body: ['Nunito', 'sans-serif'],
      },
      boxShadow: {
        soft: '0 20px 50px rgba(79, 124, 255, 0.22)',
        glow: '0 0 40px rgba(255, 178, 0, 0.3)',
      },
    },
  },
  plugins: [],
};
