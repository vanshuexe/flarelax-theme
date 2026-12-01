const colors = require('tailwindcss/colors');

// Deep navy/blue scale — richer and darker than stock Pterodactyl's gray so the
// whole app (not just cards) reads as a dark, blue-branded premium panel.
const gray = {
    50: 'hsl(216, 33%, 97%)',
    100: 'hsl(214, 20%, 88%)',
    200: 'hsl(213, 19%, 74%)',
    300: 'hsl(213, 16%, 58%)',
    400: 'hsl(215, 16%, 44%)',
    500: 'hsl(217, 19%, 32%)',
    600: 'hsl(219, 24%, 24%)',
    700: 'hsl(221, 28%, 17%)',
    800: 'hsl(222, 32%, 12%)',
    900: 'hsl(224, 38%, 8%)',
    950: 'hsl(226, 42%, 5%)',
};

// FlareLax brand blues sampled from the logo (flame + wordmark).
// The primary scale is driven by CSS variables so the accent colour picked in
// Admin -> Settings -> Appearance can re-theme the whole panel at runtime.
const primary = {
    50: 'rgb(var(--primary-50))',
    100: 'rgb(var(--primary-100))',
    200: 'rgb(var(--primary-200))',
    300: 'rgb(var(--primary-300))',
    400: 'rgb(var(--primary-400))',
    500: 'rgb(var(--primary-500))',
    600: 'rgb(var(--primary-600))',
    700: 'rgb(var(--primary-700))',
    800: 'rgb(var(--primary-800))',
    900: 'rgb(var(--primary-900))',
    950: 'rgb(var(--primary-950))',
};

const cyan = {
    50: '#e6fbff',
    100: '#cdf6ff',
    200: '#9eefff',
    300: '#5ee4ff',
    400: '#07cffd',
    500: '#02adfd',
    600: '#018ffd',
    700: '#016efc',
    800: '#0057f4',
    900: '#0037cc',
};

module.exports = {
    content: [
        './resources/scripts/**/*.{js,ts,tsx}',
    ],
    theme: {
        extend: {
            fontFamily: {
                sans: ['Inter', '"IBM Plex Sans"', '"Roboto"', 'system-ui', 'sans-serif'],
                header: ['Inter', '"IBM Plex Sans"', '"Roboto"', 'system-ui', 'sans-serif'],
            },
            colors: {
                black: '#070a12',
                // "primary" and "neutral" are deprecated, prefer the use of "blue" and "gray"
                // in new code.
                primary: primary,
                gray: gray,
                neutral: gray,
                cyan: cyan,
            },
            fontSize: {
                '2xs': '0.625rem',
            },
            transitionDuration: {
                250: '250ms',
            },
            borderColor: theme => ({
                default: theme('colors.neutral.500', 'currentColor'),
            }),
            boxShadow: {
                glow: '0 10px 34px -10px rgb(var(--primary-500) / 0.55)',
            },
        },
    },
    plugins: [
        require('@tailwindcss/line-clamp'),
        require('@tailwindcss/forms')({
            strategy: 'class',
        }),
    ]
};
