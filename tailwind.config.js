/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    // List source folders explicitly: "./**/*" also scans node_modules, which
    // made every page load and build crawl.
    "./*.tsx",
    "./{components,features,hooks,services}/**/*.{ts,tsx}",
  ],
  theme: {
    extend: {
      spacing: {
        // Room for the floating bottom navigation on phones and tablets
        nav: 'calc(6rem + env(safe-area-inset-bottom))',
      },
      animation: {
        fadeIn: 'fadeIn 0.3s ease-out',
        slideUp: 'slideUp 0.3s ease-out',
        'bounce-slow': 'bounce 3s infinite',
      },
      keyframes: {
        fadeIn: {
          '0%': { opacity: '0' },
          '100%': { opacity: '1' },
        },
        slideUp: {
          '0%': { transform: 'translateY(20px)', opacity: '0' },
          '100%': { transform: 'translateY(0)', opacity: '1' },
        }
      }
    },
  },
  plugins: [],
}