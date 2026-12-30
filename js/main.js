/*
Author:         Leakfa Team
Author URI:     https://leakfa.com
Version:        4.6.0
*/

// Input Normalization
function convertDigits(value) {
    return String(value)
        .replace(/[\u06F0-\u06F9]/g, function(d) { return d.charCodeAt(0) - 0x06F0; })
        .replace(/[\u0660-\u0669]/g, function(d) { return d.charCodeAt(0) - 0x0660; });
}

function normalizePhone(value) {
    var v = convertDigits(value).trim();
    var compact = v.replace(/[\s\-().\u200c\u200e\u200f]/g, '');
    if (!/^\+?\d+$/.test(compact)) return v;

    var match = compact.match(/^(?:\+98|0098|98)(9\d{9})$/);
    return match ? '0' + match[1] : compact;
}

function normalizeEmail(value) {
    return String(value).toLowerCase().trim();
}

function normalizeIdentifier(value) {
    return normalizeEmail(normalizePhone(value));
}

function normalizeTyping(value) {
    return convertDigits(value).toLowerCase();
}

function isValidPhone(value) {
    return /^09\d{9}$/.test(value);
}

function isValidIdentifier(value) {
    return isValidPhone(value) || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
}

var INVALID_IDENTIFIER_TEXT = 'شماره یا ایمیل را بررسی کن. نمونه درست: 09123456789 یا name@example.com';
var INVALID_PHONE_TEXT = 'شماره تلفن را بررسی کن. نمونه درست: 09123456789';

// Event Listeners
document.addEventListener('DOMContentLoaded', function() {

    // Turnstile
    if (typeof turnstile !== 'undefined') {
        initTurnstileWidget();
    }

    // Navbar toggler
    var toggler = document.querySelector('.navbar-toggler');
    var navCollapse = document.getElementById('navbar');

    if (toggler && navCollapse) {
        navCollapse.addEventListener('show.bs.collapse', function() {
            toggler.setAttribute('aria-expanded', 'true');
        });
        navCollapse.addEventListener('hide.bs.collapse', function() {
            toggler.setAttribute('aria-expanded', 'false');
        });

        var navLinks = navCollapse.querySelectorAll('.navbar-nav:not(.nav-social) .nav-link:not(.dropdown-toggle)');
        navLinks.forEach(function(link) {
            link.addEventListener('click', function() {
                if (window.innerWidth < 992) {
                    var bsCollapse = bootstrap.Collapse.getInstance(navCollapse);
                    if (bsCollapse) bsCollapse.hide();
                }
            });
        });
    }

    // Real-time input normalization
    var phoneInput = document.getElementById('phone');
    if (phoneInput) {
        phoneInput.addEventListener('input', function() {
            var pos = null;
            try { pos = this.selectionStart; } catch (e) {}
            var converted = normalizeTyping(this.value);
            if (converted !== this.value) {
                this.value = converted;
                if (typeof pos === 'number') {
                    try { this.setSelectionRange(pos, pos); } catch (e) {}
                }
            }
        });

        phoneInput.addEventListener('blur', function() {
            var normalized = normalizeIdentifier(this.value);
            if (normalized !== this.value) {
                this.value = normalized;
            }
        });
    }

});

window.addEventListener('load', function() {
    initTurnstileWidget();
});

// Utilities
const delay = s => {
    return new Promise(function (resolve, reject) {
        setTimeout(resolve, s);
    });
};

Object.size = function (obj) {
    return Object.keys(obj).length;
};

function escapeHtml(str) {
    var div = document.createElement('div');
    div.textContent = str;
    return div.innerHTML;
}

async function sha1(text) {
    const digest = await crypto.subtle.digest('SHA-1', new TextEncoder().encode(text));
    return Array.from(new Uint8Array(digest), b => b.toString(16).padStart(2, '0')).join('');
}

// Search (one-step)
let searchBusy = false;

async function one_step(form) {
    if (searchBusy) return;

    var normalized = normalizeIdentifier(form.phone.value);
    if (!isValidIdentifier(normalized)) {
        showToast(INVALID_IDENTIFIER_TEXT, 'error');
        return;
    }

    form.phone.value = '';
    $('.search-btn-text').hide();
    $('.search-btn-spinner').show();

    var hash;

    try {
        hash = await sha1(normalized);
    } catch (e) {
        resetSearchButton();
        showToast('مرورگر شما از کدگذاری پشتیبانی نمی‌کند', 'error');
        return;
    }

    return search_by_core(hash);
}

function resetSearchButton() {
    $('.search-btn-spinner').hide();
    $('.search-btn-text').show().text('بررسی نشت اطلاعات');
    $('#search').removeAttr('disabled');
}

// Share Result
function getShareButtons() {
    return `
        <div class="share-bar">
            <span class="share-bar-label">اشتراک‌گذاری نتیجه:</span>
            <div class="share-bar-buttons">
                <button type="button" class="share-btn share-btn-save" onclick="captureResult('save')" title="ذخیره تصویر">
                    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>
                    <span>ذخیره</span>
                </button>
                <button type="button" class="share-btn share-btn-telegram" onclick="captureResult('telegram')" title="اشتراک در تلگرام">
                    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="18" height="18" fill="currentColor"><path d="M11.944 0A12 12 0 0 0 0 12a12 12 0 0 0 12 12 12 12 0 0 0 12-12A12 12 0 0 0 12 0a12 12 0 0 0-.056 0zm4.962 7.224c.1-.002.321.023.465.14a.506.506 0 0 1 .171.325c.016.093.036.306.02.472-.18 1.898-.962 6.502-1.36 8.627-.168.9-.499 1.201-.82 1.23-.696.065-1.225-.46-1.9-.902-1.056-.693-1.653-1.124-2.678-1.8-1.185-.78-.417-1.21.258-1.91.177-.184 3.247-2.977 3.307-3.23.007-.032.014-.15-.056-.212s-.174-.041-.249-.024c-.106.024-1.793 1.14-5.061 3.345-.48.33-.913.49-1.302.48-.428-.008-1.252-.241-1.865-.44-.752-.245-1.349-.374-1.297-.789.027-.216.325-.437.893-.663 3.498-1.524 5.83-2.529 6.998-3.014 3.332-1.386 4.025-1.627 4.476-1.635z"/></svg>
                    <span>تلگرام</span>
                </button>
                <button type="button" class="share-btn share-btn-twitter" onclick="captureResult('twitter')" title="اشتراک در توییتر">
                    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="18" height="18" fill="currentColor"><path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"/></svg>
                    <span>توییتر</span>
                </button>
                <button type="button" class="share-btn share-btn-instagram" onclick="captureResult('instagram')" title="اشتراک در اینستاگرام">
                    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="18" height="18" fill="currentColor"><path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zM12 0C8.741 0 8.333.014 7.053.072 2.695.272.273 2.69.073 7.052.014 8.333 0 8.741 0 12c0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98C8.333 23.986 8.741 24 12 24c3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98C15.668.014 15.259 0 12 0zm0 5.838a6.162 6.162 0 100 12.324 6.162 6.162 0 000-12.324zM12 16a4 4 0 110-8 4 4 0 010 8zm6.406-11.845a1.44 1.44 0 100 2.881 1.44 1.44 0 000-2.881z"/></svg>
                    <span>اینستاگرام</span>
                </button>
            </div>
        </div>`;
}

var SHARE_TEXT = 'نتیجه بررسی نشت اطلاعات من در لیک‌فا\n\n#leakfa #لیکفا';

function svgToDataUri(svg) {
    return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
}

function downloadBlob(blob, filename) {
    var url = URL.createObjectURL(blob);
    var link = document.createElement('a');
    link.download = filename;
    link.href = url;
    link.style.display = 'none';
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(function() { URL.revokeObjectURL(url); }, 1500);
}

async function captureResult(action) {
    var card = document.querySelector('.search-result-card');
    if (!card) return;

    var wrapper = null;

    try {
        var isDanger = card.classList.contains('danger');
        var iconColor = isDanger ? '#dc2626' : '#16a34a';
        var iconBg = isDanger ? '#fee2e2' : '#dcfce7';

        wrapper = document.createElement('div');
        wrapper.style.cssText = 'position:fixed;top:-9999px;left:-9999px;background:#fff;padding:24px;border-radius:16px;width:' + Math.min(card.offsetWidth + 48, 600) + 'px;direction:rtl;font-family:Vazir,sans-serif;';

        var clone = card.cloneNode(true);

        var cloneShareBar = clone.querySelector('.share-bar');
        if (cloneShareBar) cloneShareBar.remove();

        var cloneFooter = clone.querySelector('.result-footer-links');
        if (cloneFooter) cloneFooter.remove();

        clone.style.animation = 'none';
        clone.style.opacity = '1';
        clone.style.transform = 'none';
        clone.style.margin = '0';

        var iconDiv = clone.querySelector('.result-icon');
        if (iconDiv) {
            iconDiv.style.background = iconBg;
            iconDiv.style.width = '72px';
            iconDiv.style.height = '72px';
            iconDiv.style.borderRadius = '50%';
            iconDiv.style.display = 'flex';
            iconDiv.style.alignItems = 'center';
            iconDiv.style.justifyContent = 'center';
            iconDiv.style.margin = '0 auto 16px auto';
            iconDiv.style.direction = 'ltr';

            var svgMarkup;
            if (isDanger) {
                svgMarkup = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="36" height="36" fill="none" stroke="' + iconColor + '" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>';
            } else {
                svgMarkup = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="36" height="36" fill="none" stroke="' + iconColor + '" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M22 11.08V12a10 10 0 11-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/></svg>';
            }

            var iconImg = document.createElement('img');
            iconImg.src = svgToDataUri(svgMarkup);
            iconImg.width = 36;
            iconImg.height = 36;
            iconDiv.innerHTML = '';
            iconDiv.appendChild(iconImg);
        }

        clone.querySelectorAll('.breach-list-item-icon').forEach(function(iconSpan) {
            var breachSvg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="#dc2626" stroke-width="2"><circle cx="12" cy="12" r="10"/><line x1="15" y1="9" x2="9" y2="15"/><line x1="9" y1="9" x2="15" y2="15"/></svg>';
            var img = document.createElement('img');
            img.src = svgToDataUri(breachSvg);
            img.width = 18;
            img.height = 18;
            iconSpan.innerHTML = '';
            iconSpan.appendChild(img);
        });

        wrapper.appendChild(clone);

        var watermark = document.createElement('div');
        watermark.style.cssText = 'display:flex;align-items:center;justify-content:center;gap:8px;margin-top:16px;padding-top:14px;border-top:1px solid #e0e0e0;color:#3f617b;font-size:13px;font-weight:500;';
        watermark.innerHTML = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="#3f617b" stroke-width="1.5"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><path d="M9 12l2 2 4-4"/></svg> <span style="color:#3f617b;">لیک‌فا - leakfa.com</span>';
        wrapper.appendChild(watermark);

        document.body.appendChild(wrapper);

        var canvas = await html2canvas(wrapper, {
            backgroundColor: '#ffffff',
            scale: 2,
            useCORS: true,
            logging: false
        });

        wrapper.remove();

        var blob = await new Promise(function(resolve) {
            canvas.toBlob(resolve, 'image/png');
        });
        if (!blob) {
            throw new Error('canvas.toBlob returned null');
        }

        if (action === 'save') {
            downloadBlob(blob, 'leakfa-result.png');
            return;
        }

        var file = new File([blob], 'leakfa-result.png', { type: 'image/png' });

        if (navigator.share && navigator.canShare && navigator.canShare({ files: [file] })) {
            try {
                await navigator.share({
                    title: 'نتیجه بررسی نشت اطلاعات - لیک‌فا',
                    text: SHARE_TEXT,
                    files: [file]
                });
                return;
            } catch (e) {
                if (e && e.name === 'AbortError') return;
            }
        }

        downloadBlob(blob, 'leakfa-result.png');

        if (action === 'telegram') {
            var tgText = encodeURIComponent(SHARE_TEXT);
            window.open('https://t.me/share/url?url=' + encodeURIComponent('https://leakfa.com/search') + '&text=' + tgText, '_blank');
        } else if (action === 'twitter') {
            var twText = encodeURIComponent(SHARE_TEXT);
            window.open('https://twitter.com/intent/tweet?text=' + twText, '_blank');
        } else if (action === 'instagram') {
            showToast('تصویر ذخیره شد! آن را در استوری یا پست اینستاگرام به اشتراک بگذارید.', 'success');
            return;
        }

        showToast('تصویر ذخیره شد! می‌توانید آن را پیوست کنید.', 'success');
    } catch (err) {
        console.error('Capture error:', err);
        showToast('خطا در ایجاد تصویر', 'error');
    } finally {
        if (wrapper) wrapper.remove();
    }
}

// Hide search extras
function hideSearchExtras() {
    document.querySelectorAll('.trust-badges, .how-it-works, .search-alt-link').forEach(function(el) {
        el.style.overflow = 'hidden';
        el.style.maxHeight = el.scrollHeight + 'px';
        requestAnimationFrame(function() {
            el.style.transition = 'max-height 0.3s ease, opacity 0.3s ease, margin 0.3s ease';
            el.style.maxHeight = '0';
            el.style.opacity = '0';
            el.style.marginTop = '0';
            el.style.marginBottom = '0';
        });
    });
}

function showSearchExtras() {
    document.querySelectorAll('.trust-badges, .how-it-works, .search-alt-link').forEach(function(el) {
        el.style.transition = 'max-height 0.3s ease, opacity 0.3s ease, margin 0.3s ease';
        el.style.maxHeight = el.scrollHeight + 'px';
        el.style.opacity = '1';
        el.style.removeProperty('margin-top');
        el.style.removeProperty('margin-bottom');
        el.addEventListener('transitionend', function handler() {
            el.style.removeProperty('max-height');
            el.style.removeProperty('overflow');
            el.removeEventListener('transitionend', handler);
        });
    });
}

// Rate Limiting
var DAY_MS = 24 * 60 * 60 * 1000;

function readCounter(key) {
    try {
        var data = JSON.parse(localStorage.getItem(key) || '{}');
        return (data && typeof data === 'object') ? data : {};
    } catch (e) {
        return {};
    }
}

function writeCounter(key, data) {
    try {
        localStorage.setItem(key, JSON.stringify(data));
    } catch (e) {}
}

function incrementDailyCount(key) {
    var now = Date.now();
    var data = readCounter(key);

    if (!data.expiry || now > data.expiry) {
        data = { count: 0, expiry: now + DAY_MS };
    }

    data.count = (Number(data.count) || 0) + 1;
    writeCounter(key, data);
}

function checkDailyLimit(key, max, message) {
    var now = Date.now();
    var data = readCounter(key);

    if (!data.expiry || now > data.expiry) {
        try { localStorage.removeItem(key); } catch (e) {}
        return false;
    }

    if ((Number(data.count) || 0) >= max) {
        showToast(message, 'info', 5000);
        return true;
    }
    return false;
}

function incrementSearchCount() {
    incrementDailyCount("searchCount");
}

function checkSearchLimit() {
    return checkDailyLimit("searchCount", 20, "سقف جستجوی امروزت تموم شد! فردا دوباره سر بزن.");
}

// Turnstile
const TS_RETRY_MS = 3000;
const TS_RETRY_DELAY_MS = TS_RETRY_MS + 2000;
const TS_MAX_FAILURES = 3;
const TS_WAIT_MS = 60000;
const TS_STALL_MS = 25000;
const TS_MAX_IDLE_STALLS = 3;
const TS_CLICK_MS = 60000;
const TS_TOKEN_MAX_AGE_MS = 240000;
const TS_FATAL_CODES = ['110100', '110110', '110200', '200100', '400020', '400021', '400070'];

let turnstileWidget = null;
let turnstileOverlay = null;
let turnstilePending = null;
let turnstileQueue = Promise.resolve();
let turnstileToken = null;
let turnstileTokenTime = 0;
let turnstileStartedAt = 0;
let turnstileInteractive = false;
let turnstileAlive = false;
let turnstileStalls = 0;

function tsError(message, code) {
    const e = new Error(message);
    e.code = code || null;
    return e;
}

function tsShowBox() {
    if (!turnstileOverlay) return;
    turnstileOverlay.style.cssText =
        'position:fixed;top:0;left:0;width:100%;height:100%;z-index:100000;' +
        'display:flex;align-items:center;justify-content:center;background:rgba(15,23,42,.55);';
}

function tsHideBox() {
    if (!turnstileOverlay) return;
    turnstileOverlay.style.cssText = 'position:fixed;top:-1000px;left:-1000px;';
}

function tsArmTimer(ms, message) {
    if (!turnstilePending) return;
    clearTimeout(turnstilePending.timer);
    turnstilePending.timer = setTimeout(function () {
        tsSettle(tsError(message));
    }, ms);
}

function tsSettle(err, token) {
    if (!turnstilePending) return;
    const p = turnstilePending;
    turnstilePending = null;
    clearTimeout(p.timer);
    tsHideBox();
    if (err) p.reject(err); else p.resolve(token);
}

function tsMarkStart(delayMs) {
    turnstileToken = null;
    turnstileInteractive = false;
    turnstileAlive = false;
    turnstileStartedAt = Date.now() + (delayMs || 0);
}

function tsRestart() {
    tsMarkStart();
    tsHideBox();
    turnstile.reset(turnstileWidget);
}

function tsWatchdog() {
    if (turnstileAlive || turnstileToken || turnstileInteractive) return;
    if (!turnstilePending && turnstileStalls >= TS_MAX_IDLE_STALLS) return;
    const limit = turnstileStalls < 2 ? TS_STALL_MS : TS_STALL_MS * 2;
    if (Date.now() - turnstileStartedAt > limit) {
        turnstileStalls++;
        tsRestart();
    }
}

function tsOnToken(token) {
    turnstileInteractive = false;
    if (turnstilePending) {
        tsSettle(null, token);
        setTimeout(tsRestart, 0);
    } else {
        turnstileToken = token;
        turnstileTokenTime = Date.now();
    }
}

function tsOnError(code) {
    code = String(code);
    console.error('Turnstile error:', code);
    const crashed = code === '300030' || code === '300031';
    tsMarkStart(crashed ? 0 : TS_RETRY_DELAY_MS);
    tsHideBox();

    if (turnstilePending) {
        turnstilePending.failures++;
        if (TS_FATAL_CODES.indexOf(code) !== -1 || turnstilePending.failures >= TS_MAX_FAILURES) {
            tsSettle(tsError('turnstile-error', code));
        } else {
            tsArmTimer(Math.max(turnstilePending.deadline - Date.now(), 10000), 'turnstile-timeout');
        }
    }
    return true;
}

function initTurnstileWidget() {
    if (turnstileWidget !== null) return true;
    if (typeof turnstile === 'undefined') return false;

    const overlay = document.createElement('div');
    overlay.setAttribute('role', 'dialog');
    overlay.setAttribute('aria-label', 'تأیید امنیتی');
    overlay.innerHTML =
        '<div style="background:#fff;padding:20px 10px;border-radius:12px;text-align:center;box-shadow:0 8px 32px rgba(0,0,0,.25);">' +
        '<p style="margin:0 0 14px;color:#334155;font-weight:500;">برای ادامه، تیک تأیید را بزنید</p>' +
        '<div class="ts-widget" style="min-width:300px;"></div></div>';
    document.body.appendChild(overlay);
    turnstileOverlay = overlay;
    tsHideBox();

    let id = null;
    try {
        tsMarkStart();
        id = turnstile.render(overlay.querySelector('.ts-widget'), {
            sitekey: TURNSTILE_SITE_KEY,
            appearance: 'interaction-only',
            theme: 'light',
            language: 'fa',
            retry: 'auto',
            'retry-interval': TS_RETRY_MS,
            callback: tsOnToken,
            'error-callback': tsOnError,
            'expired-callback': function () { tsMarkStart(); },
            'timeout-callback': function () {
                tsMarkStart();
                tsSettle(tsError('turnstile-no-click'));
            },
            'unsupported-callback': function () { tsSettle(tsError('turnstile-unsupported')); },
            'before-interactive-callback': function () {
                turnstileInteractive = true;
                if (turnstilePending) {
                    tsShowBox();
                    tsArmTimer(TS_CLICK_MS, 'turnstile-no-click');
                }
            },
            'after-interactive-callback': function () {
                turnstileInteractive = false;
                tsHideBox();
                tsArmTimer(TS_WAIT_MS, 'turnstile-timeout');
            }
        });
    } catch (e) {
        console.error('Turnstile render failed:', e);
    }

    if (id === undefined || id === null) {
        overlay.remove();
        turnstileOverlay = null;
        return false;
    }
    turnstileWidget = id;

    window.addEventListener('message', function (e) {
        if (e.origin === 'https://challenges.cloudflare.com') {
            turnstileAlive = true;
            turnstileStalls = 0;
        }
    });
    setInterval(tsWatchdog, 1000);
    return true;
}

async function requestTurnstileToken() {
    for (let i = 0; i < 150 && typeof turnstile === 'undefined'; i++) {
        await delay(100);
    }
    if (!initTurnstileWidget()) {
        throw tsError('turnstile-unavailable');
    }

    if (turnstileToken && Date.now() - turnstileTokenTime < TS_TOKEN_MAX_AGE_MS) {
        const token = turnstileToken;
        tsRestart();
        return token;
    }

    return new Promise(function (resolve, reject) {
        turnstilePending = { resolve: resolve, reject: reject, timer: null, deadline: Date.now() + TS_WAIT_MS, failures: 0 };

        if (turnstileInteractive) {
            tsShowBox();
            tsArmTimer(TS_CLICK_MS, 'turnstile-no-click');
            return;
        }

        tsArmTimer(TS_WAIT_MS, 'turnstile-timeout');

        const age = Date.now() - turnstileStartedAt;
        if (turnstileToken || age < 0 || age > TS_WAIT_MS) {
            try {
                tsRestart();
            } catch (e) {
                tsSettle(e);
            }
        }
    });
}

function getTurnstileToken() {
    const p = turnstileQueue.then(requestTurnstileToken);
    turnstileQueue = p.catch(function () {});
    return p;
}

function turnstileFailMessage(err) {
    if (err && err.message === 'turnstile-unavailable') {
        return 'اسکریپت تأیید امنیتی بارگذاری نشد. مسدودکننده تبلیغات را خاموش کن یا سرور VPN را عوض کن، بعد صفحه را دوباره باز کن.';
    }
    if (err && err.message === 'turnstile-no-click') {
        return 'تیک تأیید امنیتی زده نشد. دوباره امتحان کن و تیک را بزن.';
    }
    const code = err && err.code ? ' (کد ' + escapeHtml(String(err.code)) + ')' : '';
    return 'خطا در تأیید امنیتی' + code + '. اگر از VPN استفاده می‌کنی سرورش را عوض کن، اگر مسدودکننده تبلیغات داری خاموشش کن، بعد دوباره امتحان کن.';
}

// Core Search
function buildBreachCard(result) {
    var breachItems = Object.keys(result).map(function(source) {
        var line = escapeHtml(source) + ': ' + result[source].map(function(item) { return escapeHtml(item); }).join('، ');
        return `
            <li class="breach-list-item">
                <span class="breach-list-item-icon">
                    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><line x1="15" y1="9" x2="9" y2="15"/><line x1="9" y1="9" x2="15" y2="15"/></svg>
                </span>
                <span>${line}</span>
            </li>`;
    }).join('');

    return `
        <div class="search-result-card danger">
            <div class="result-icon">
                <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>
            </div>
            <h2 class="result-title">اوه نه، خبر بد!</h2>
            <p class="result-description">یه ردی از اطلاعات شما در نشت‌های داده پیدا کردیم...🕵️<br/>وقتشه یکم به امنیتش برسی.</p>
            <ul class="breach-list">${breachItems}</ul>
            <div class="result-footer-links">
                <a href="/leaks" class="result-footer-link">📋 فهرست نشت‌ها</a>
                <a href="/faq#what-should-i-do-if-leaked" class="result-footer-link">❓ باید چکار کنم؟</a>
            </div>
            ${getShareButtons()}
        </div>`;
}

function buildCleanCard() {
    return `
        <div class="search-result-card success">
            <div class="result-icon">
                <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M22 11.08V12a10 10 0 11-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/></svg>
            </div>
            <h2 class="result-title">خبر خوب!</h2>
            <p class="result-description">فعلاً هیچ ردی از اطلاعات شما در نشت‌های داده پیدا نکردیم...😌<br/>مراقبش باش.</p>
            <div class="result-footer-links">
                <a href="/notify" class="result-footer-link">🔔 وقتی نشتی پیدا شد باخبرم کن!</a>
            </div>
            ${getShareButtons()}
        </div>`;
}

async function search_by_core(hash, hashed = false) {
    if (searchBusy) return;

    if (checkSearchLimit()) {
        resetSearchButton();
        return;
    }

    searchBusy = true;

    try {
        $('#search').attr('disabled', true);

        if (!hashed) {
            var searchEl = $('#search')[0];
            if (searchEl) searchEl.blur();
            $('.search-btn-text').text('درحال کدگذاری...');
            showToast('درحال کدگذاری...');
            await delay(700);
            Swal.close();
        }

        showToast('درحال بررسی امنیتی...');
        $('.search-btn-text').text('در حال بررسی امنیتی...');

        let token;
        try {
            token = await getTurnstileToken();
        } catch (err) {
            console.error('Turnstile failed:', err);
            Swal.close();
            showToast(turnstileFailMessage(err), 'error');
            return;
        }

        incrementSearchCount();
        showToast('درحال جستجو...');
        $('.search-btn-text').text('در حال جستجو...');

        let res;
        try {
            const response = await fetch('/api/search.php', {
                method: 'POST',
                headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
                body: new URLSearchParams({ "hash": hash, "token": token }).toString()
            });
            res = await response.json();
        } catch (fetchError) {
            Swal.close();
            showToast('خطا در ارتباط با سرور', 'error');
            return;
        }

        await delay(700);
        Swal.close();
        resetSearchButton();
        await delay(100);

        if (res.status == 0) {
            let searchResultsDiv = document.getElementById('searchResults');
            let hasBreach = Object.size(res.result) > 0;

            searchResultsDiv.innerHTML = hasBreach ? buildBreachCard(res.result) : buildCleanCard();
            hideSearchExtras();

            setTimeout(function() {
                searchResultsDiv.scrollIntoView({ behavior: 'smooth', block: 'start' });
            }, 350);
        } else {
            showToast('خطای سرور: ' + escapeHtml(res.error || ''), 'error');
        }
    } finally {
        searchBusy = false;
        resetSearchButton();
    }
}

// Hash Generator
async function gen_sha1(form) {
    $('#hash').val("");

    var normalized = normalizeIdentifier(form.phone.value);
    if (!isValidIdentifier(normalized)) {
        showToast(INVALID_IDENTIFIER_TEXT, 'error');
        return;
    }

    $('#genhash span').text('درحال کدگذاری...');
    $('#genhash').attr('disabled', true);
    showToast('درحال کدگذاری...');

    try {
        await delay(700);
        Swal.close();
        $('#hash').val(await sha1(normalized));
    } catch (e) {
        Swal.close();
        showToast('مرورگر شما از کدگذاری پشتیبانی نمی‌کند', 'error');
    } finally {
        $('#genhash span').text('تولید هش');
        $('#genhash').removeAttr('disabled');
    }
}

// Search (two-step)
function two_step(form) {
    search_by_hash(form.hash.value, true);
}

let twoStepBusy = false;

async function search_by_hash(hash, hashed = false) {
    if (twoStepBusy) return;
    if (checkSearchLimit()) {
        return;
    }

    twoStepBusy = true;

    try {
        $('#search').attr('disabled', true);

        if (!hashed) {
            var searchEl = $('#search')[0];
            if (searchEl) searchEl.blur();
            $('#search').text('درحال کدگذاری...');
            showToast('درحال کدگذاری...');
            await delay(700);
            Swal.close();
        }

        showToast('درحال بررسی امنیتی...');
        $('#search').text('در حال بررسی امنیتی...');

        let token;
        try {
            token = await getTurnstileToken();
        } catch (err) {
            console.error('Turnstile failed:', err);
            Swal.close();
            showToast(turnstileFailMessage(err), 'error');
            return;
        }

        incrementSearchCount();
        showToast('درحال جستجو...');
        $('#search').text('در حال جستجو...');

        let res;
        try {
            const response = await fetch('/api/search.php', {
                method: 'POST',
                headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
                body: new URLSearchParams({ "hash": hash, "token": token }).toString()
            });
            res = await response.json();
        } catch (fetchError) {
            Swal.close();
            showToast('خطا در ارتباط با سرور', 'error');
            return;
        }

        await delay(700);
        Swal.close();
        await delay(100);

        if (res.status == 0) {
            if (Object.size(res.result) > 0) {
                let breach = [];
                Object.keys(res.result).forEach(function(source) {
                    breach.push(escapeHtml(source) + ': ' + res.result[source].map(function(item) { return escapeHtml(item); }).join('، '));
                });
                Swal.fire({
                    icon: 'error',
                    title: 'اوه نه، یه خبر بد',
                    confirmButtonText: "باشه",
                    html: `یه ردی از اطلاعات شما در نشت‌های داده پیدا کردیم...<br/>وقتشه یکم به امنیتش برسی.<br/><br/><h4>موارد افشا شده</h4>${breach.join('<br/>')}`,
                    footer: '<a href="/notify">باخبرم کن</a>｜<a href="/leaks">فهرست نشت های عمده</a>｜<a href="/faq#what-should-i-do-if-leaked">باید چکار کنم؟</a>'
                });
            } else {
                Swal.fire({
                    icon: 'success',
                    title: 'خبر خوب!',
                    confirmButtonText: "باشه",
                    html: 'فعلاً هیچ ردی از اطلاعات شما در نشت‌های داده پیدا نکردیم...<br/>مراقبش باش.',
                    footer: '<a href="/notify">وقتی نشتی پیدا شد باخبرم کن!</a>'
                });
            }
        } else {
            Swal.fire({
                icon: 'error',
                title: 'خطای سرور',
                confirmButtonText: "باشه",
                text: res.error
            });
        }
    } finally {
        twoStepBusy = false;
        $('#search').text('جستجو').removeAttr('disabled');
    }
}

// Notify
function post_form(url, data) {
    return fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams(data).toString()
    }).then(function (response) {
        return response.json();
    });
}

function notify_link_func(form) {
    if (checkDailyLimit("notifyLinkCount", 5, "سقف ارسال لینک امروزت تموم شد! فردا دوباره امتحان کن.")) {
        return;
    }

    $('#notify_link').attr('disabled', true);
    showToast('درحال بررسی امنیتی...');

    let email = normalizeEmail(form.notify_link_form_email.value);

    getTurnstileToken().then(function (token) {
        incrementDailyCount("notifyLinkCount");
        showToast('درحال ارسال...');

        post_form('/api/notify.php', {
            "action": "send_link",
            "email": email,
            "token": token
        })
        .then(function (res) {
            $('#notify_link').removeAttr('disabled');
            Swal.close();

            if (res.status == 0) {
                $('#notify_link_form').hide();
                $('#notify_link_sent').show();
            } else {
                Swal.fire({
                    icon: 'error',
                    title: 'خطایی روی داد',
                    confirmButtonText: "باشه",
                    text: res.error
                });
            }
        })
        .catch(error => {
            $('#notify_link').removeAttr('disabled');
            Swal.close();
            showToast('خطا در ارتباط با سرور', 'error');
        });
    }).catch(error => {
        console.error('Turnstile failed:', error);
        $('#notify_link').removeAttr('disabled');
        Swal.close();
        showToast(turnstileFailMessage(error), 'error');
    });
}

function manage_func(action, data) {
    let buttons = $('#manage button');
    buttons.attr('disabled', true);

    data.t = $('#manage').attr('data-token');
    data.action = action;

    post_form('/api/notify.php', data)
    .then(function (res) {
        buttons.removeAttr('disabled');
        Swal.fire({
            icon: res.status == 0 ? 'success' : 'error',
            title: res.status == 0 ? 'انجام شد' : 'خطایی روی داد',
            confirmButtonText: "باشه",
            text: res.status == 0 ? res.message : res.error
        }).then(function () {
            if (res.status == 0) {
                location.reload();
            }
        });
    })
    .catch(error => {
        buttons.removeAttr('disabled');
        showToast('خطا در ارتباط با سرور', 'error');
    });
}

// Toast
function showToast(title, type = "info", timer) {
    var options = {
        icon: type,
        title: title,
        toast: true,
        position: 'top-end',
        showConfirmButton: false
    };

    if (timer === undefined && type === 'error') timer = 8000;
    if (timer) options.timer = timer;

    Swal.fire(options);
}
