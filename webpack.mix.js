/**
 * ===========================
 * Webpack-Mix config
 * ===========================
 *
 * Contents
 *
 * 🎚️ Settings
 * 🎭 Hashing
 * 🎨 Styles
 * 🎨 Styles: PostCSS
 * 🎨 Styles: Polyfills
 * 🎨 Styles: Vendor
 * 🎨 Styles: Other
 * 📑 Scripts
 * 📑 Scripts: Polyfills
 * 📑 Scripts: Auto import libraries
 * 📑 Scripts: Linting
 * 🏞 Images
 * 🎆 Icons
 * 🗂️ Static
 * 🚧 Webpack-dev-server
 */

// 🎚️ Base config
const config = require('./webpack.mix.settings.js');

// 🎚️ Imports
const mix = require("laravel-mix");
const path = require("path");
const globby = require("globby");

// 🎚️ Source folders
const source = {
    icons: path.resolve(config.srcIcons),
    images: path.resolve(config.srcImages),
    scripts: path.resolve(config.srcScripts),
    styles: path.resolve(config.srcStyles),
    static: path.resolve(config.srcStatic),
};

// 🎚️ Misc
mix.setPublicPath(config.publicFolder)
mix.disableNotifications()
mix.webpackConfig({ resolve: { alias: source } })

// 🎚️ Source maps
if (process.env.SOURCE_MAPS === 'true') {
    mix.sourceMaps()
}

/**
 * 🎭 Hashing
 */
if (mix.inProduction()) {

    // Allow versioning in production
    mix.version()

    /* Make sure dynamically imported chunks are versioned too */
    mix.webpackConfig({
        output: {
            chunkFilename: config.publicBuildFolder + '/[name].js?id=[chunkhash]',
        }
    });
}

/**
 * 🎨 Styles: Main
 * https://laravel-mix.com/docs/6.0/sass
 */
// Get a list of style files within the base styles folder
let styleFiles = globby.sync(`${source.styles}/*.{scss,sass}`);

// Create an asset for every style file
styleFiles.forEach(styleFile => {
    mix.sass(
        styleFile,
        path.join(config.publicFolder, config.publicBuildFolder)
    )
});

/**
 * 🎨 Styles: PostCSS
 * Extend Css with plugins
 */
const postCssPlugins = [
    // https://tailwindcss.com/docs/guides/laravel#configure-tailwind-with-laravel-mix
    require('tailwindcss')('./tailwind.config.js'),

    /**
     * 🎨 Styles: Polyfills
     * Postcss preset env lets you use pre-implemented css features
     * See https://cssdb.org/ for supported features
     * https://github.com/csstools/postcss-preset-env#readme
     */
    require("postcss-preset-env")({
        stage: 1,
        features: {
            'focus-within-pseudo-class': false
        }
    }),
];
mix.options({ postCss: postCssPlugins });


/**
 * 🎨 Styles: Other
 * https://laravel-mix.com/docs/6.0/api#optionsoptions
 */
mix.options({
    // Disable processing css urls for speed
    // https://laravel-mix.com/docs/4.0/css-preprocessors#css-url-rewriting
    processCssUrls: false,

    // Disable calc because it's buggy with nested parentheses
    cssNano: {calc: false}
});

/**
 * 📑 Scripts: Main
 * Script files are transpiled to vanilla JavaScript
 * https://laravel-mix.com/docs/6.0/mixjs
 */
const scriptFiles = globby.sync(`${source.scripts}/*.{js,mjs}`);
scriptFiles.forEach(scriptFile => {
    mix.js(scriptFile, config.publicBuildFolder).vue()
});

// Vue compile-time feature flags. Mix 6 defines __VUE_OPTIONS_API__ and
// __VUE_PROD_DEVTOOLS__, but not this one (added in Vue 3.4)
// https://vuejs.org/api/compile-time-flags
mix.define({
    __VUE_PROD_HYDRATION_MISMATCH_DETAILS__: 'false',
});

/**
 * 📑 Scripts: Polyfills
 * Automatically add polyfills for target browsers with core-js@3
 * See "browserslist" in package.json for your targets.
 * Note that this only polyfills your scripts, NOT scripts imported from node_modules
 * https://github.com/zloirock/core-js/blob/master/docs/2019-03-19-core-js-3-babel-and-a-look-into-the-future.md
 * https://github.com/scottcharlesworth/laravel-mix-polyfill#options
 */
require("laravel-mix-polyfill");
mix.polyfill({
    enabled: mix.inProduction(),
    useBuiltIns: "usage", // Only add a polyfill when a feature is used
    targets: false, // "false" makes the config use browserslist targets in package.json
    corejs: 3,
    debug: false, // "true" to check which polyfills are being used
});

/**
 * 📑 Scripts: Auto import libraries
 * Make JavaScript libraries available without an import
 * https://laravel-mix.com/docs/6.0/autoloading
 */
mix.autoload({
    //jquery: ["$", "jQuery", "window.jQuery"],
});

/**
 * 📑 Scripts: Vendor
 * Separate the JavaScript code imported from node_modules
 * https://laravel-mix.com/docs/6.0/extract
 */
if (!mix.inProduction()) {
    mix.extract([])
} else {
    mix.extract(config.vendor) // Specify exact packages to add to the vendor file
}

/**
 * 📑 Scripts: Linting
 */
if (process.env.LINT === 'true' && !mix.inProduction()) {
    require("laravel-mix-eslint");
    mix.eslint();
}

/**
 * 🏞 Images
 * Images are optimized and copied to the build directory
 * https://github.com/Klathmon/imagemin-webpack-plugin#api
 */
if (config.imagemin) {
    require("laravel-mix-imagemin");
    mix.imagemin(
        {
            from: path.join(source.images, "**/*"),
            to: config.publicBuildFolder,
            context: config.srcImages,
        },
        {},
        {
            gifsicle: {interlaced: true},
            mozjpeg: {progressive: true, arithmetic: false},
            optipng: {optimizationLevel: 3}, // Lower number = speedier/reduced compression
            svgo: {
                plugins: [{
                    name: 'preset-default',
                    params: {
                        overrides: {
                            convertPathData: false,
                            convertColors: {currentColor: false},
                            removeViewBox: false,
                            cleanupIDs: false
                        },
                        removeDimensions: true,
                    }
                }],
            },
        }
    )
}

/**
 * 🎆 Icons
 * Individual SVG icons are optimised then combined into a single cacheable SVG
 * https://github.com/kisenka/svg-sprite-loader#configuration
 */
if (config.icons) {
    require("laravel-mix-svg-sprite");
    mix.svgSprite(source.icons, path.join(config.publicBuildFolder, "sprite.svg"), {
        symbolId: filePath => `icon-${path.parse(filePath).name}`,
        extract: true,
    });

    // Icon options
    mix.options({
        imgLoaderOptions: {
            svgo: {
                plugins: [
                    {
                    name: 'preset-default',
                    params: {
                        overrides: {
                            convertColors: {currentColor: false},
                            removeViewBox: false,
                        }
                    },
                    removeDimensions: true,
                }],
            },
        },
    });
}

/**
 * 🗂️ Static
 * Additional folders with no transform requirements are copied to your build folders
 */
mix.copyDirectory(
    source.static,
    path.join(config.publicFolder, config.publicBuildFolder)
);

/**
 * 🚧 Webpack-dev-server (v5)
 * Laravel Mix 6 ships webpack-dev-server v4; package.json overrides it to v5.
 * https://webpack.js.org/configuration/dev-server/
 */
const chokidar = require('chokidar');
const net = require('net');

const devServerHttps = config.devProxyDomain.includes("https://");
const devProxyUrl = new URL(
    /^https?:\/\//.test(config.devProxyDomain) ? config.devProxyDomain : `http://${config.devProxyDomain}`
);
const devProxyHostname = devProxyUrl.hostname;
const devProxyPort = Number(devProxyUrl.port) || (devProxyUrl.protocol === "https:" ? 443 : 80);

/**
 * Is the proxied site reachable? Checked with a TCP connection and cached
 * briefly, so starting or stopping the local site is picked up without a restart.
 */
let proxyCheck = { at: 0, reachable: null };
function proxyTargetReachable() {
    if (Date.now() - proxyCheck.at < 3000 && proxyCheck.pending) {
        return proxyCheck.pending;
    }
    const pending = new Promise((resolve) => {
        const socket = net.connect({ host: devProxyHostname, port: devProxyPort });
        const done = (ok) => { socket.destroy(); resolve(ok); };
        socket.setTimeout(1000, () => done(false));
        socket.once("connect", () => done(true));
        socket.once("error", () => done(false));
    }).then((reachable) => {
        if (reachable !== proxyCheck.reachable) {
            console.log(reachable
                ? `\n[dev-server] Proxying pages to ${config.devProxyDomain}\n`
                : `\n[dev-server] ${config.devProxyDomain} is not reachable: serving ./${config.publicFolder} directly.`
                  + `\n             Set DEFAULT_SITE_URL in .env to proxy your local site.\n`);
        }
        proxyCheck.reachable = reachable;
        return reachable;
    });
    proxyCheck = { ...proxyCheck, at: Date.now(), pending };
    return pending;
}

mix.options({
    hmrOptions: {
        // Still read by Mix to write the public/hot file URL
        https: devServerHttps,
        host: "localhost",
        port: config.devServerPort
    }
});

mix.webpackConfig({
    devServer: {
        open: true,
        // Hostname of the proxied site, so its pages may open the HMR websocket
        allowedHosts: [devProxyHostname],
        headers: {
            "Access-Control-Allow-Origin": "*",
            "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, PATCH, OPTIONS",
            "Access-Control-Allow-Headers": "X-Requested-With, content-type, Authorization"
        },
        proxy: [
            {
                context: ["**"],
                target: config.devProxyDomain,
                changeOrigin: true,
                secure: false,
            },
        ],
    },
});

// Mix 6 sets dev server options that webpack-dev-server v5 no longer accepts,
// so translate them once Mix has finished building its config.
mix.override((webpackConfig) => {
    const devServer = webpackConfig.devServer;
    if (!devServer) {
        return;
    }

    delete devServer.https;
    delete devServer.onBeforeSetupMiddleware;

    devServer.server = devServerHttps ? "https" : "http";

    devServer.setupMiddlewares = (middlewares, server) => {
        // Mix's fix for hot update chunks requested with a leading double slash
        // e.g. GET http://localhost:8080//js/app.[hash].hot-update.js
        middlewares.unshift({
            name: "mix-double-slash-fix",
            middleware: (req, _res, next) => {
                req.url = req.url.replace(/^\/\//, "/");
                next();
            },
        });

        // When the proxied site can't be reached, serve the public folder
        // (e.g. the demo pages in web/) instead of returning a proxy error.
        // Inserted just before the proxy, after webpack-dev-middleware, so
        // compiled assets are still served from memory with HMR.
        const express = require(require.resolve("express", {
            paths: [path.dirname(require.resolve("webpack-dev-server/package.json"))],
        }));
        const servePublic = express.static(path.resolve(config.publicFolder));
        const proxyIndex = middlewares.findIndex((m) => m.name === "http-proxy-middleware");
        middlewares.splice(proxyIndex === -1 ? middlewares.length : proxyIndex, 0, {
            name: "public-folder-fallback",
            middleware: (req, res, next) => {
                proxyTargetReachable().then((reachable) => {
                    if (reachable) {
                        return next();
                    }
                    servePublic(req, res, () => {
                        res.statusCode = 404;
                        res.setHeader("Content-Type", "text/plain; charset=utf-8");
                        res.end(`Not found in ./${config.publicFolder}: ${req.url}\n`
                            + `(${config.devProxyDomain} is not reachable; set DEFAULT_SITE_URL in .env to proxy your local site.)`);
                    });
                });
            },
        });

        // Full page reload when templates change
        chokidar.watch(config.devWatchPaths, {
                alwaysStat: true,
                atomic: false,
                followSymlinks: false,
                ignoreInitial: true,
                ignorePermissionErrors: true,
                persistent: true,
                usePolling: true,
            }
        ).on("all", () => {
            server.sendMessage(server.webSocketServer.clients, "content-changed");
        });

        return middlewares;
    };
});
