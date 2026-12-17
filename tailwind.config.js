/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    './app/**/*.{js,jsx}',
    './components/**/*.{js,jsx}',
  ],
  theme: {
    extend: {
      // Satu sumber warna: channel RGB di :root (app/globals.css), diambil dari logo-mi.png.
      colors: Object.fromEntries([
        'primary', 'primary-dark', 'primary-container', 'on-primary-container', 'primary-fixed', 'primary-fixed-variant',
        'secondary', 'secondary-container', 'accent', 'accent-container', 'gold', 'gold-container',
        'surface', 'surface-bright', 'surface-dim', 'surface-container', 'surface-container-low', 'surface-container-lowest',
        'surface-container-high', 'surface-container-highest', 'on-surface', 'on-surface-variant', 'outline', 'outline-variant',
        'error', 'error-container',
      ].map(n => [n, `rgb(var(--c-${n}) / <alpha-value>)`])),
      spacing: { '4.5': '1.125rem', '5.5': '1.375rem' },
      borderRadius: { xl: '0.75rem', '2xl': '1.25rem' },
      fontFamily: { sans: ['Poppins', 'system-ui', 'sans-serif'] },
    },
  },
  plugins: [],
};
