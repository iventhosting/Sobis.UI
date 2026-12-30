/* ==========================================================================
   Sobis.UI — Standalone Browser Interop Helpers
   Popover positioning, outside-click, scroll, focus, theme, file download & print.
   ========================================================================== */

(function (global) {
    'use strict';

    // ── Popover / Dropdown Positioning + Outside-Click ──────────────────────
    const popoverRegistry = new Map();

    function positionPopover(root, panelRef) {
        if (!root || !panelRef) return;

        try {
            if (typeof panelRef.showPopover === 'function') {
                panelRef.showPopover();
            }
        } catch (e) { }

        const rect = root.getBoundingClientRect();
        const isFixedWidth = panelRef.classList.contains('sbs-date-panel') || panelRef.hasAttribute('data-sbs-fixed-width');
        panelRef.style.position = 'fixed';
        panelRef.style.left = rect.left + 'px';
        panelRef.style.right = 'auto';
        panelRef.style.width = isFixedWidth ? '' : (rect.width + 'px');
        panelRef.style.margin = '0';
        panelRef.style.zIndex = '999999';
        panelRef.style.maxHeight = '';

        const margin = 8;
        const spaceBelow = global.innerHeight - rect.bottom - margin;
        const spaceAbove = rect.top - margin;
        const panelHeight = panelRef.offsetHeight;
        let openUp = panelRef.classList.contains('sbs-combo-panel-up');

        if (!openUp && panelHeight > spaceBelow && spaceAbove > spaceBelow) {
            openUp = true;
        } else if (openUp && panelHeight > spaceAbove && spaceBelow > spaceAbove) {
            openUp = false;
        }

        if (openUp) {
            panelRef.style.top = 'auto';
            panelRef.style.bottom = (global.innerHeight - rect.top + 4) + 'px';
        } else {
            panelRef.style.top = (rect.bottom + 4) + 'px';
            panelRef.style.bottom = 'auto';
        }

        const available = openUp ? spaceAbove : spaceBelow;
        if (panelHeight > available) {
            panelRef.style.maxHeight = Math.max(120, available) + 'px';
            panelRef.style.overflowY = 'auto';
        }

        const panelWidth = panelRef.offsetWidth;
        if (rect.left + panelWidth > global.innerWidth - margin) {
            panelRef.style.left = Math.max(margin, global.innerWidth - panelWidth - margin) + 'px';
        }
    }

    // Sayfa/kapsayıcı kayınca açık panel kapanmaz, tetikleyicisinin yanında kalır. Yalnız tetikleyici görünür alandan
    // çıkarsa kapanır. Panelin kendi içindeki kaydırma ve tetikleyiciyi içermeyen kapsayıcıların kaydırması yok sayılır.
    global.addEventListener('scroll', function (e) {
        const target = e.target;
        if (target && typeof target.closest === 'function') {
            if (target.closest('.sbs-combo-panel') || target.closest('.sbs-popover-panel')) {
                return;
            }
        }

        popoverRegistry.forEach(function (entry, root) {
            if (entry.panel && target && target.nodeType === 1 && entry.panel.contains(target)) return;
            if (target && target.nodeType === 1 && !target.contains(root)) return;

            const rect = root.getBoundingClientRect();
            const outOfView = rect.bottom < 0 || rect.top > global.innerHeight || rect.right < 0 || rect.left > global.innerWidth;
            if (!outOfView && entry.panel) {
                positionPopover(root, entry.panel);
                return;
            }
            try {
                entry.dotNetRef.invokeMethodAsync(entry.callbackMethod);
            } catch (err) { }
        });
    }, true);

    // Açılır kutu bir <label> içindeyse seçeneğe tıklamak tarayıcıda etiketin düğmesini de tıklatır ve kutu yeniden açılır.
    // Panel içindeki tıklamanın bu varsayılan etkisi kapatılır; panelin kendi giriş ve düğmeleri etkilenmez.
    document.addEventListener('click', function (e) {
        const target = e.target;
        if (!target || typeof target.closest !== 'function') return;
        const panel = target.closest('.sbs-combo-panel, .sbs-popover-panel, .sbs-date-panel');
        if (!panel || !panel.closest('label')) return;
        const own = target.closest('input, button, select, textarea, a, label');
        if (own && panel.contains(own)) return;
        e.preventDefault();
    }, true);

    // Tekerlek panelin üstündeyken sayfaya geçmez: panelde kayabilecek alan yoksa (liste başı/sonu, arama, başlık)
    // olay durdurulur. Aksi halde sayfa kayıp paneli tetikleyiciden koparır.
    function panelWheelGuard(panel) {
        return function (e) {
            let el = e.target;
            while (el && el !== panel.parentNode) {
                if (el.nodeType === 1) {
                    const style = global.getComputedStyle(el);
                    const scrollable = (style.overflowY === 'auto' || style.overflowY === 'scroll') && el.scrollHeight > el.clientHeight;
                    if (scrollable) {
                        const up = e.deltaY < 0;
                        if (up && el.scrollTop > 0) return;
                        if (!up && el.scrollTop + el.clientHeight < el.scrollHeight - 1) return;
                    }
                }
                if (el === panel) break;
                el = el.parentNode;
            }
            e.preventDefault();
        };
    }

    const popover = {
        attach: function (root, dotNetRef, panelRef, callbackMethod) {
            if (!root || popoverRegistry.has(root)) return;

            const method = callbackMethod || 'OnOutsideClick';
            const listener = function (e) {
                if (!root.contains(e.target) && (!panelRef || !panelRef.contains(e.target))) {
                    try {
                        dotNetRef.invokeMethodAsync(method);
                    } catch (err) { }
                }
            };

            setTimeout(function () {
                document.addEventListener('mousedown', listener);
            }, 0);

            const wheel = panelRef ? panelWheelGuard(panelRef) : null;
            if (wheel) panelRef.addEventListener('wheel', wheel, { passive: false });

            popoverRegistry.set(root, {
                dotNetRef: dotNetRef,
                listener: listener,
                wheel: wheel,
                panel: panelRef,
                callbackMethod: method
            });

            if (panelRef) {
                positionPopover(root, panelRef);
            }
        },

        reposition: function (root) {
            const entry = popoverRegistry.get(root);
            if (entry && entry.panel) {
                positionPopover(root, entry.panel);
            }
        },

        detach: function (root) {
            const entry = popoverRegistry.get(root);
            if (!entry) return;

            document.removeEventListener('mousedown', entry.listener);
            if (entry.panel && entry.wheel) {
                entry.panel.removeEventListener('wheel', entry.wheel);
            }
            if (entry.panel) {
                try {
                    if (typeof entry.panel.hidePopover === 'function') {
                        entry.panel.hidePopover();
                    }
                } catch (e) { }
            }
            popoverRegistry.delete(root);
        }
    };

    // ── Generic Outside-Click Helper (Drawers, Menus, Tooltips) ─────────────
    const outsideClickRegistry = new Map();

    const clickOutside = {
        attach: function (element, dotNetRef, callbackMethod) {
            if (!element || outsideClickRegistry.has(element)) return;

            const method = callbackMethod || 'OnOutsideClick';
            const listener = function (e) {
                if (!element.contains(e.target)) {
                    try {
                        dotNetRef.invokeMethodAsync(method);
                    } catch (err) { }
                }
            };

            setTimeout(function () {
                document.addEventListener('mousedown', listener);
            }, 0);

            outsideClickRegistry.set(element, listener);
        },

        detach: function (element) {
            const listener = outsideClickRegistry.get(element);
            if (!listener) return;
            document.removeEventListener('mousedown', listener);
            outsideClickRegistry.delete(element);
        }
    };

    // ── Scroll Helpers ──────────────────────────────────────────────────────
    const savedScrollPositions = {};

    const scroll = {
        toBottom: function (element) {
            if (element) {
                element.scrollTop = element.scrollHeight;
            }
        },

        toElement: function (elementId) {
            const element = document.getElementById(elementId);
            if (element && typeof element.scrollIntoView === 'function') {
                element.scrollIntoView({ behavior: 'smooth', block: 'center' });
            }
        },

        rowIntoView: function (selector) {
            const el = document.querySelector(selector);
            if (el && typeof el.scrollIntoView === 'function') {
                el.scrollIntoView({ block: 'nearest', inline: 'nearest' });
            }
        },

        savePosition: function (containerSelector) {
            const container = document.querySelector(containerSelector);
            if (container) {
                savedScrollPositions[containerSelector] = {
                    x: container.scrollLeft,
                    y: container.scrollTop
                };
            }
        },

        restorePosition: function (containerSelector) {
            const pos = savedScrollPositions[containerSelector];
            if (pos) {
                const container = document.querySelector(containerSelector);
                if (container) {
                    setTimeout(function () {
                        container.scrollTo({ left: pos.x, top: pos.y, behavior: 'instant' });
                    }, 50);
                }
            }
        }
    };

    // ── Focus & Keyboard Helpers ────────────────────────────────────────────
    const focus = {
        element: function (el) {
            if (el && typeof el.focus === 'function') {
                try { el.focus(); } catch (e) { }
            }
        },

        byId: function (id) {
            const el = document.getElementById(id);
            if (el && typeof el.focus === 'function') {
                try { el.focus(); } catch (e) { }
            }
        },

        guardArrowKeys: function (id) {
            const el = document.getElementById(id);
            if (!el || el.dataset.sbsArrowGuard) return;
            el.dataset.sbsArrowGuard = '1';
            el.addEventListener('keydown', function (e) {
                if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
                    e.preventDefault();
                }
            });
        }
    };

    // ── Theme Helpers ───────────────────────────────────────────────────────
    const theme = {
        get: function () {
            try {
                return localStorage.getItem('sobis-theme') === 'light' ? 'light' : 'dark';
            } catch (e) {
                return 'dark';
            }
        },

        set: function (value) {
            const normalized = value === 'light' ? 'light' : 'dark';
            try {
                localStorage.setItem('sobis-theme', normalized);
            } catch (e) { }

            if (normalized === 'light') {
                document.documentElement.setAttribute('data-theme', 'light');
            } else {
                document.documentElement.removeAttribute('data-theme');
            }

            if (global.chrome && global.chrome.webview) {
                try {
                    global.chrome.webview.postMessage(JSON.stringify({ type: 'TEMA_DEGISTI', theme: normalized }));
                } catch (e) { }
            }

            return normalized;
        },

        toggle: function () {
            return theme.set(theme.get() === 'light' ? 'dark' : 'light');
        },

        init: function () {
            return theme.set(theme.get());
        }
    };

    // ── File Download & HTML Print Helpers ──────────────────────────────────
    const file = {
        downloadBytes: function (fileName, contentType, byteArray) {
            const blob = new Blob([byteArray], { type: contentType });
            const url = URL.createObjectURL(blob);
            const anchorElement = document.createElement('a');
            anchorElement.href = url;
            anchorElement.download = fileName || '';
            document.body.appendChild(anchorElement);
            anchorElement.click();
            anchorElement.remove();
            setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
        }
    };

    const print = {
        html: function (htmlContent, title) {
            const printFrame = document.createElement('iframe');
            printFrame.style.position = 'fixed';
            printFrame.style.right = '0';
            printFrame.style.bottom = '0';
            printFrame.style.width = '0';
            printFrame.style.height = '0';
            printFrame.style.border = '0';
            document.body.appendChild(printFrame);

            const printDocument = printFrame.contentWindow.document;
            printDocument.open();
            printDocument.write('<html><head><title>' + (title || '') + '</title>');
            printDocument.write('<style>' +
                '@page { size: A4 landscape; margin: 0; }' +
                'html, body { margin: 0; padding: 0; font-family: sans-serif; font-size: 11px; }' +
                'table.print-shell { width: 100%; border-collapse: collapse; border: 0; }' +
                'table.print-shell > thead > tr > td, table.print-shell > tfoot > tr > td { border: 0; padding: 0; height: 10mm; }' +
                'table.print-shell > tbody > tr > td { border: 0; padding: 0 10mm; }' +
                'table.print-shell table { width: 100%; border-collapse: collapse; }' +
                'table.print-shell table thead { display: table-header-group; }' +
                'table.print-shell table tr { break-inside: avoid; page-break-inside: avoid; }' +
                'table.print-shell table th, table.print-shell table td { border: 1px solid #ddd; padding: 6px 8px; text-align: left; }' +
                'table.print-shell table th { background-color: #f2f2f2; }' +
                '</style>');
            printDocument.write('</head><body>');
            printDocument.write('<table class="print-shell"><thead><tr><td></td></tr></thead><tbody><tr><td>');
            printDocument.write(htmlContent || '');
            printDocument.write('</td></tr></tbody><tfoot><tr><td></td></tr></tfoot></table>');
            printDocument.write('</body></html>');
            printDocument.close();

            setTimeout(function () {
                printFrame.contentWindow.focus();
                printFrame.contentWindow.print();
                setTimeout(function () { printFrame.remove(); }, 1000);
            }, 300);
        }
    };

    // ── Rich Text (SbsRichTextBox) ─────────────────────────────────────────
    // contenteditable + execCommand; paste is inserted as plain text; value pushed debounced and on blur.
    const rteState = new WeakMap();
    const rte = {
        attach: function (el, dotnet, debounceMs) {
            if (!el || rteState.has(el)) return;
            let timer = null;
            const push = function () {
                if (timer) { clearTimeout(timer); timer = null; }
                dotnet.invokeMethodAsync('SbsRteInput', el.innerHTML);
            };
            const onInput = function () {
                if (timer) clearTimeout(timer);
                timer = setTimeout(push, debounceMs || 300);
            };
            const onPaste = function (e) {
                if (el.getAttribute('contenteditable') !== 'true') return;
                e.preventDefault();
                const text = (e.clipboardData || global.clipboardData).getData('text/plain') || '';
                document.execCommand('insertText', false, text);
            };
            el.addEventListener('input', onInput);
            el.addEventListener('blur', push);
            el.addEventListener('paste', onPaste);
            rteState.set(el, { onInput: onInput, push: push, onPaste: onPaste, clear: function () { if (timer) clearTimeout(timer); } });
        },
        detach: function (el) {
            const st = el && rteState.get(el);
            if (!st) return;
            st.clear();
            el.removeEventListener('input', st.onInput);
            el.removeEventListener('blur', st.push);
            el.removeEventListener('paste', st.onPaste);
            rteState.delete(el);
        },
        setHtml: function (el, html) {
            if (!el) return;
            if (el.innerHTML !== html) el.innerHTML = html;
        },
        exec: function (el, command) {
            if (!el) return;
            if (document.activeElement !== el && !el.contains(document.activeElement)) el.focus();
            document.execCommand(command, false, null);
            el.dispatchEvent(new Event('input', { bubbles: true }));
        },
        focus: function (el) {
            if (!el) return;
            el.focus();
            const range = document.createRange();
            range.selectNodeContents(el);
            range.collapse(false);
            const sel = global.getSelection();
            sel.removeAllRanges();
            sel.addRange(range);
        }
    };

    // ── SbsGrid Column Resizing ─────────────────────────────────────────────
    // Widths are kept on the <col> elements only: Blazor never writes to them, so they survive re-renders.
    const MIN_COLUMN_WIDTH = 40;

    function resizeTarget(e) {
        const handle = e.target && e.target.closest ? e.target.closest('.sbs-grid-resizer') : null;
        const th = handle && handle.closest('th');
        const table = th && th.closest('table');
        const group = table && table.querySelector(':scope > colgroup');
        return group ? { handle: handle, th: th, table: table, group: group } : null;
    }

    document.addEventListener('pointerdown', function (e) {
        const t = e.button === 0 ? resizeTarget(e) : null;
        if (!t) return;
        e.preventDefault();
        const cols = t.group.children;
        const cells = t.th.parentElement.children;
        const start = t.th.getBoundingClientRect().width;
        const startX = e.clientX;
        let moved = false;

        function onMove(ev) {
            if (!moved) {
                if (Math.abs(ev.clientX - startX) < 2) return;
                moved = true;
                // Freeze every column at its current width so only the dragged one changes.
                const widths = Array.from(cells, function (c) { return c.getBoundingClientRect().width; });
                widths.forEach(function (w, i) { if (cols[i]) cols[i].style.width = w + 'px'; });
                t.group.setAttribute('data-sized', '');
                t.table.classList.add('sbs-grid-resizing');
            }
            const col = cols[t.th.cellIndex];
            if (col) col.style.width = Math.max(MIN_COLUMN_WIDTH, start + ev.clientX - startX) + 'px';
        }
        function onEnd() {
            t.handle.removeEventListener('pointermove', onMove);
            t.handle.removeEventListener('pointerup', onEnd);
            t.handle.removeEventListener('pointercancel', onEnd);
            t.table.classList.remove('sbs-grid-resizing');
        }
        // Capture keeps the drag alive outside the header and routes the closing click to the handle, so it never sorts.
        t.handle.setPointerCapture(e.pointerId);
        t.handle.addEventListener('pointermove', onMove);
        t.handle.addEventListener('pointerup', onEnd);
        t.handle.addEventListener('pointercancel', onEnd);
    });

    document.addEventListener('dblclick', function (e) {
        const t = resizeTarget(e);
        if (!t) return;
        t.group.removeAttribute('data-sized');
        Array.from(t.group.children).forEach(function (c) { c.style.width = ''; });
    });

    // ── Public Namespace ────────────────────────────────────────────────────
    global.sobisUI = {
        popover: popover,
        clickOutside: clickOutside,
        scroll: scroll,
        focus: focus,
        theme: theme,
        file: file,
        print: print,
        rte: rte
    };

    // ── Backward-Compatible Global Aliases (preserve existing host overrides if loaded) ──
    if (!global.sbsComboOutsideClick) {
        global.sbsComboOutsideClick = popover;
    }
    if (!global.sbsScrollRowIntoView) {
        global.sbsScrollRowIntoView = scroll.rowIntoView;
    }
    if (!global.sbsOkTuslariImlecKoru) {
        global.sbsOkTuslariImlecKoru = focus.guardArrowKeys;
    }
    if (!global.downloadFileFromBytes) {
        global.downloadFileFromBytes = file.downloadBytes;
    }
    if (!global.printHtml) {
        global.printHtml = print.html;
    }
    if (!global.scrollInterop) {
        global.scrollInterop = {
            scrollToBottom: scroll.toBottom,
            scrollToElement: scroll.toElement,
            saveScrollPosition: scroll.savePosition,
            restoreScrollPosition: scroll.restorePosition
        };
    }
    if (!global.sobisTheme) {
        global.sobisTheme = {
            get: theme.get,
            set: theme.set,
            toggle: theme.toggle
        };
    }
})(window);
