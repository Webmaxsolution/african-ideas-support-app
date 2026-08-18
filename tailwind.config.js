/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        ai: {
          navy: {
            DEFAULT: '#002D62',
            dark: '#001E42',
            light: '#07397B',
            surface: '#0B4694',
          },
          blue: {
            DEFAULT: '#165AC5',
            hover: '#124CA6',
            light: '#E8F1FC',
            subtle: '#D3E4F9',
          },
          bg: '#F0F4F8',
          card: '#FFFFFF',
          text: {
            primary: '#0F172A',
            secondary: '#64748B',
            muted: '#94A3B8',
          },
        },
        whatsapp: {
          light: '#25D366',
          DEFAULT: '#128C7E',
          dark: '#075E54',
          teal: '#00A884',
          bg: '#EFEAE2',
          bubble: '#DCF8C6',
        },
      },
      boxShadow: {
        subtle: '0 1px 3px 0 rgba(0, 45, 98, 0.04), 0 1px 2px 0 rgba(0, 45, 98, 0.02)',
        card: '0 4px 12px -2px rgba(0, 45, 98, 0.06), 0 2px 6px -1px rgba(0, 45, 98, 0.03)',
        floating: '0 20px 25px -5px rgba(0, 45, 98, 0.12), 0 10px 10px -5px rgba(0, 45, 98, 0.06)',
      },
    },
  },
  plugins: [],
}
