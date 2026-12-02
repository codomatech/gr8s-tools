// SAST configuration for the gr8s tools. Run with `pnpm security`.
//
// The dependency audit (`pnpm audit`) covers known-vulnerable packages; these
// ESLint security rules cover unsafe code patterns (eval, child_process,
// non-literal requires, weak crypto, object-injection-style access, etc.).
import globals from 'globals'
import security from 'eslint-plugin-security'

export default [
    {
        files: ['src/**/*.js'],
        ignores: ['src/diff_match_patch_uncompressed.js'],
        languageOptions: {
            ecmaVersion: 'latest',
            sourceType: 'module',
            globals: {
                ...globals.node,
                ...globals.browser,
            },
        },
    },
    security.configs.recommended,
    {
        files: ['src/main.js'],
        rules: {
            // The CLI deliberately reads the user-selected build directory.
            'security/detect-non-literal-fs-filename': 'off',
        },
    },
    {
        files: ['src/tar.js'],
        rules: {
            // Fixed-offset typed-array writes; not object-injection sinks.
            'security/detect-object-injection': 'off',
        },
    },
]
