// ESLint flat config
// https://eslint.org/docs/latest/use/configure/configuration-files
const globals = require('globals');
const pluginVue = require('eslint-plugin-vue');
const compat = require('eslint-plugin-compat');

module.exports = [
    {
        ignores: ['web/**', 'node_modules/**'],
    },
    ...pluginVue.configs['flat/base'],
    compat.configs['flat/recommended'],
    {
        files: ['src/scripts/**/*.{js,mjs,jsx,vue}'],
        languageOptions: {
            ecmaVersion: 'latest',
            sourceType: 'module',
            globals: {
                ...globals.browser,
            },
        },
        rules: {
            strict: [0],
            'prefer-spread': [0],
            'no-plusplus': ['error', { allowForLoopAfterthoughts: true }],
            'prefer-arrow-callback': ['error', { allowNamedFunctions: true }],
        },
    },
];
