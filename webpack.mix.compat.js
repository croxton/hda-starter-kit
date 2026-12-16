/**
 * Laravel Mix 6 compatibility shim for current webpack 5
 *
 * Older webpack versions have known vulnerabilities, so instead of pinning
 * webpack this file patches the two places where Mix 6's toolchain relies on
 * webpack internals that have since changed:
 *
 * 1. Mix requires `webpack/lib/SizeFormatHelpers`, which webpack removed in 5.94
 *    (it now lives at `webpack/lib/util/formatSize`). That import is redirected
 *    to this file.
 * 2. svg-sprite-loader rewrites a RawSource's private fields and clears both its
 *    cached string and buffer. webpack-sources >= 3.3 hashes from those cached
 *    fields, so hot reloading crashed with "Cannot read properties of undefined
 *    (reading 'length')". The string cache is restored after each rewrite.
 *
 * Loaded before Mix via NODE_OPTIONS="--require ./webpack.mix.compat.js"
 * (see the npm scripts in package.json). Requires Node >= 22.15 for module.registerHooks.
 */
const { registerHooks } = require('node:module');
const { pathToFileURL } = require('node:url');

// 2. svg-sprite-loader RawSource fix (must run before svg-sprite-loader is loaded)
try {
    const replacePath = require.resolve('svg-sprite-loader/lib/utils/replace-in-module-source');
    const replaceInModuleSource = require(replacePath);
    require.cache[replacePath].exports = function patchedReplaceInModuleSource(module, replacements) {
        const result = replaceInModuleSource(module, replacements);
        const source = module._source;
        if (source && typeof source === 'object' && typeof source._value === 'string') {
            source._valueAsString = source._value;
        }
        return result;
    };
} catch (e) {
    // svg-sprite-loader not installed: nothing to patch
}

// 1. SizeFormatHelpers redirect
registerHooks({
    resolve(specifier, context, nextResolve) {
        if (specifier === 'webpack/lib/SizeFormatHelpers') {
            return { url: pathToFileURL(__filename).href, shortCircuit: true };
        }
        return nextResolve(specifier, context);
    },
});

module.exports = {
    formatSize: (size) => require('webpack/lib/util/formatSize')(size),
};
