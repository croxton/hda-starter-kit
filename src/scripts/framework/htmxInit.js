/*
 * Htmx init
 *
 * Initialise htmx
 */

export default class HtmxInit {

    constructor() {

        // log all events for debugging
        //htmx.logger = function(elt, event, data) {
        //    if(console) {
        //        console.log("INFO:", event, elt, data);
        //    }
        //}
        //htmx.logAll();

        // hx-history-preserve extension
        (function () {

            let cache = {
                now : {},
                next : {}
            };

            function saveToCache(dom, store) {
                let markers = dom.querySelectorAll('[hx-history-preserve]');
                if (markers) {
                    for (let i=0; i<markers.length; ++i) {
                        if (typeof markers[i].id !== 'undefined') {
                            cache[store][markers[i].id] = markers[i].outerHTML;
                        }
                    }
                }
            }

            function rotateCache() {
                // prune cache of any markers not found in current document
                let prunedCache = {};
                for (let key in cache.now) {
                    let el = document.getElementById(key);
                    if (el) {
                        prunedCache[key] = cache.now[key];
                    }
                    el = null;
                }
                cache.now = prunedCache;

                // Merge incoming cache, ready for the next history save
                if (Object.keys(cache.next).length > 0) {
                    cache.now = {
                        ...cache.now,
                        ...cache.next
                    };
                    cache.next = {};
                }
            }

            htmx.defineExtension('history-preserve', {

                init : function() {
                    // On page load, cache the initial dom state of preserved
                    // elements before they are manipulated by JS
                    function initCache() {
                        saveToCache(document, 'now');
                    }
                    if (document.readyState === 'loading') {
                        document.addEventListener('DOMContentLoaded', initCache);
                    } else {
                        initCache();
                    }
                },

                onEvent : function(name, event) {

                    if (name === "htmx:beforeSwap") {
                        // On swap, save the initial dom state of any preserved
                        // elements in the incoming DOM.
                        // We won't need this until the *next* request that
                        // triggers a history save
                        let incomingDOM = new DOMParser().parseFromString(event.detail.xhr.response, "text/html");
                        if (incomingDOM) {
                            saveToCache(incomingDOM, 'next');
                        }
                        incomingDOM = null;
                    }

                    if (name === "htmx:historyItemCreated") {
                        if (event.detail.item.content) {
                            // Overwrite content with our restored markup
                            // *before* it is saved to the history cache...
                            let cachedDOM = new DOMParser().parseFromString(event.detail.item.content, "text/html");
                            for (let key in cache.now) {
                                let el = cachedDOM.getElementById(key);
                                if (el) {
                                    el.outerHTML = cache.now[key];
                                }
                                el = null;
                            }
                            event.detail.item.content = cachedDOM.body.innerHTML;

                            // Rotate cache for next time
                            rotateCache();
                        }
                    }

                    if (name === 'htmx:historyRestore') {
                        // Update the cache of preserved elements that will be
                        // restored on the next request that triggers a history save
                        // (cache hit: item.content, cache miss: serverResponse)
                        let restored = event?.detail?.item?.content ?? event?.detail?.serverResponse;
                        if (restored) {
                            let restoredDOM = new DOMParser().parseFromString(restored, "text/html");
                            if (restoredDOM) {
                                saveToCache(restoredDOM, 'now');
                            }
                        }
                    }
                }
            });
        })();

        // handle response and swap errors:
        // hard redirect to final path, to let Craft handle it
        function redirectToFinalPath(event) {
            // pathInfo is absent for swaps that weren't made by a request (htmx 2)
            let pathInfo = event?.detail?.pathInfo;
            let path = pathInfo?.responsePath ?? pathInfo?.finalRequestPath ?? null;
            if (path) {
                try {
                    // paths may be relative, so resolve against the current location
                    let redirectUrl = new URL(path, window.location.href);
                    if (redirectUrl.origin === window.location.origin) {
                        window.location.href = redirectUrl.href;
                    }
                } catch (e) {
                    // ignore
                }
            }
        }
        htmx.on('htmx:responseError', redirectToFinalPath);
        htmx.on('htmx:swapError', redirectToFinalPath);

        // This extension adds the X-Requested-With header to requests with the value "XMLHttpRequest".
        htmx.defineExtension('ajax-header', {
            onEvent: function (name, evt) {
                if (name === "htmx:configRequest") {
                    evt.detail.headers['X-Requested-With'] = 'XMLHttpRequest';
                }
            }
        });
    }
}