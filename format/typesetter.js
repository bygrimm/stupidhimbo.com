/* typesetter — colour post text from character palettes, lay real unicode
   underlines, hand back tumblr-safe html. no dependencies.
   the goatcounter tag in index.html is a third-party script on gc.zgo.at,
   loaded without SRI like every other page here. it runs in this origin and
   can read the pad, so treat it as third-party: it is not ours. */
(function () {
  'use strict';

  /* ---------------------------------------------------------------- marks */

  var MARKS = {
    lowline: 0x0332,
    macron: 0x035f,
    doubleline: 0x0333,
    arrow: 0x0362,
    seagull: 0x033c,
    asterisk: 0x0359,
    strike: 0x0335,
    tilde: 0x0334
  };
  var MARK_CHARS = Object.keys(MARKS).map(function (k) {
    return String.fromCodePoint(MARKS[k]);
  });

  /* the fancy-font table: lower / upper / digits per style, taken from the
     messletters codepoint data rather than typed by hand. non-ASCII passes
     through, so colour spans and combining marks survive a font change. */
  var FONTS = [
    { key: 'serif-bold-italic', lower: '𝒂𝒃𝒄𝒅𝒆𝒇𝒈𝒉𝒊𝒋𝒌𝒍𝒎𝒏𝒐𝒑𝒒𝒓𝒔𝒕𝒖𝒗𝒘𝒙𝒚𝒛', upper: '𝑨𝑩𝑪𝑫𝑬𝑭𝑮𝑯𝑰𝑱𝑲𝑳𝑴𝑵𝑶𝑷𝑸𝑹𝑺𝑻𝑼𝑽𝑾𝑿𝒀𝒁', digits: '𝟎𝟏𝟐𝟑𝟒𝟓𝟔𝟕𝟖𝟗' },
    { key: 'serif-italic', lower: '𝑎𝑏𝑐𝑑𝑒𝑓𝑔𝘩𝑖𝑗𝑘𝑙𝑚𝑛𝑜𝑝𝑞𝑟𝑠𝑡𝑢𝑣𝑤𝑥𝑦𝑧', upper: '𝐴𝐵𝐶𝐷𝐸𝐹𝐺𝐻𝐼𝐽𝐾𝐿𝑀𝑁𝑂𝑃𝑄𝑅𝑆𝑇𝑈𝑉𝑊𝑋𝑌𝑍', digits: '𝟶𝟷𝟸𝟹𝟺𝟻𝟼𝟽𝟾𝟿' },
    { key: 'script-bold', lower: '𝓪𝓫𝓬𝓭𝓮𝓯𝓰𝓱𝓲𝓳𝓴𝓵𝓶𝓷𝓸𝓹𝓺𝓻𝓼𝓽𝓾𝓿𝔀𝔁𝔂𝔃', upper: '𝓐𝓑𝓒𝓓𝓔𝓕𝓖𝓗𝓘𝓙𝓚𝓛𝓜𝓝𝓞𝓟𝓠𝓡𝓢𝓣𝓤𝓥𝓦𝓧𝓨𝓩', digits: '𝟎𝟏𝟐𝟑𝟒𝟓𝟔𝟕𝟖𝟗' },
    { key: 'mono', lower: '𝚊𝚋𝚌𝚍𝚎𝚏𝚐𝚑𝚒𝚓𝚔𝚕𝚖𝚗𝚘𝚙𝚚𝚛𝚜𝚝𝚞𝚟𝚠𝚡𝚢𝚣', upper: '𝙰𝙱𝙲𝙳𝙴𝙵𝙶𝙷𝙸𝙹𝙺𝙻𝙼𝙽𝙾𝙿𝚀𝚁𝚂𝚃𝚄𝚅𝚆𝚇𝚈𝚉', digits: '𝟶𝟷𝟸𝟹𝟺𝟻𝟼𝟽𝟾𝟿' },
    { key: 'dwarf', lower: 'ᵃᵇᶜᵈᵉᶠᵍʰⁱʲᵏˡᵐⁿᵒᵖ۹ʳˢᵗᵘᵛʷˣʸᶻ', upper: 'ᴬᴮᑦᴰᴱᶠᴳᴴᴵᴶᴷᴸᴹᴺᴼᴾ۹ᴿᔆᵀᵁⱽᵂᕽᵞᙆ', digits: '⁰¹²³⁴⁵⁶⁷⁸⁹' },
    { key: 'dwarf-ii', lower: 'ₐᵦ꜀𑀘ₑ𝔣₉ₕᵢⱼₖₗₘₙₒₚᵩᵣₛₜᵤᵥ⧢ₓᵧ₂', upper: 'ABCDEFGHIJKLMNOPQRSTUVWXYZ', digits: '₀₁₂₃₄₅₆₇₈₉' },
    { key: 'fraktur', lower: '𝔞𝔟𝔠𝔡𝔢𝔣𝔤𝔥𝔦𝔧ƙ𝔩𝔪𝔫𝔬𝔭𝔮𝔯𝔰𝔱𝔲𝔳𝔴𝔵𝑦𝔷', upper: '𝒜𝔅ℭ𝔇𝔈𝔉𝔊ℌℑ𝔍𝔎𝔏𝔐𝔑𝔒𝔓𝔔ℜ𝔖𝔗𝔘𝒱𝒲𝔛𝒴𝒵', digits: '𝟶𝟷𝟸𝟹𝟺𝟻𝟼𝟽𝟾𝟿' },
    { key: 'small-caps', lower: 'ᴀʙᴄᴅᴇғɢʜɪᴊᴋʟᴍɴᴏᴘϙʀsᴛᴜᴠᴡxʏᴢ', upper: 'ABCDEFGHIJKLMNOPQRSTUVWXYZ', digits: '0123456789' }
  ];

  var FONT_BY_KEY = {};
  FONTS.forEach(function (f) { FONT_BY_KEY[f.key] = f; });

  /* reverse map for "plain": lower last so unicase styles come back lowercase */
  var REVERSE = (function () {
    var m = Object.create(null);
    FONTS.forEach(function (f) {
      [['digits', 48], ['upper', 65], ['lower', 97]].forEach(function (pair) {
        Array.from(f[pair[0]]).forEach(function (ch, i) {
          if (ch) m[ch] = String.fromCharCode(pair[1] + i);
        });
      });
    });
    return m;
  })();

  function convertFont(text, font) {
    var lower = Array.from(font.lower), upper = Array.from(font.upper), digits = Array.from(font.digits);
    var out = '';
    Array.from(text).forEach(function (ch) {
      var c = ch.codePointAt(0);
      if (c >= 97 && c <= 122) out += lower[c - 97] || ch;
      else if (c >= 65 && c <= 90) out += upper[c - 65] || ch;
      else if (c >= 48 && c <= 57) out += digits[c - 48] || ch;
      else out += ch;
    });
    return out;
  }

  function plainText(text) {
    return Array.from(text).map(function (ch) { return REVERSE[ch] || ch; }).join('');
  }

  function isWs(ch) { return /\s/.test(ch); }

  /* marks and gradients have to move whole grapheme clusters, not code points:
     splitting a decomposed accent or a ZWJ emoji detaches the base from what
     follows it. Intl.Segmenter is the only correct answer; Array.from is the
     fallback so the bench still runs on something ancient. */
  var SEGMENTER = null;
  function segment(text) {
    if (typeof Intl !== 'undefined' && Intl.Segmenter) {
      if (!SEGMENTER) SEGMENTER = new Intl.Segmenter(undefined, { granularity: 'grapheme' });
      return Array.from(SEGMENTER.segment(String(text)), function (s) { return s.segment; });
    }
    return Array.from(String(text));
  }

  /* attach a combining mark after every non-space character. stacking a
     different mark is allowed; re-applying the same one is a no-op. */
  function applyMark(text, key) {
    var cp = String.fromCodePoint(MARKS[key]);
    return segment(text).map(function (g) {
      if (/^\s+$/.test(g)) return g;
      return Array.from(g).indexOf(cp) !== -1 ? g : g + cp;
    }).join('');
  }

  function stripMark(text, key) {
    var cp = String.fromCodePoint(MARKS[key]);
    return text.split(cp).join('');
  }

  /* codepoints the bench stopped offering but old posts still carry: a strip
     pass that only knows the current row leaves them behind forever */
  var RETIRED_MARKS = [0x0336, 0x0305, 0x0331, 0x0330];

  function stripAllMarks(text) {
    return Array.from(text).filter(function (ch) {
      if (MARK_CHARS.indexOf(ch) !== -1) return false;
      return RETIRED_MARKS.indexOf(ch.codePointAt(0)) === -1;
    }).join('');
  }

  /* --------------------------------------------------------------- colour */

  function hexToRgb(h) {
    h = String(h).trim().replace('#', '');
    if (h.length === 3) h = h.split('').map(function (c) { return c + c; }).join('');
    if (!/^[0-9a-fA-F]{6}$/.test(h)) return null;
    return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)];
  }

  /* always six digits: '#f00' and '#ff0000' are the same colour and comparing
     the strings (span merging, recolour) has to agree with the eye */
  function checkHex(h) {
    var rgb = hexToRgb(h);
    return rgb ? rgbToHex(rgb) : null;
  }

  function rgbToHex(rgb) {
    return '#' + rgb.map(function (v) {
      return Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0');
    }).join('');
  }

  /* a ramp is 1–4 hex stops. n evenly spaced samples along it, piecewise. */
  function rampStops(ramp, n) {
    var cols = ramp.map(hexToRgb).filter(Boolean);
    if (!cols.length || n < 1) return [];
    if (cols.length === 1 || n === 1) {
      return Array.from({ length: n }, function () { return rgbToHex(cols[0]); });
    }
    var segs = cols.length - 1;
    return Array.from({ length: n }, function (_, i) {
      var t = (i / (n - 1)) * segs;
      var s = Math.min(Math.floor(t), segs - 1);
      var f = t - s, a = cols[s], b = cols[s + 1];
      return rgbToHex(a.map(function (v, k) { return v + (b[k] - v) * f; }));
    });
  }

  /* split n items into groups sizes, remainder going to the early groups */
  function distribute(n, groups) {
    var base = Math.floor(n / groups), rem = n % groups, out = [];
    for (var i = 0; i < groups; i++) out.push(base + (i < rem ? 1 : 0));
    return out;
  }

  /* N spaces between words. a run of two or more serialises to &nbsp; so it
     still renders after the post is pasted — one space stays a space. */
  function isColourEl(el) {
    return !!el && el.nodeType === 1 && /color\s*:/.test(el.getAttribute('style') || '');
  }

  /* does the run already carry this mark? used to make ⌘U a toggle */
  /* true only when every visible cluster carries the mark, so ⌘U on a partially
     underlined phrase finishes the job instead of stripping it */
  function carriesMark(text, key) {
    var cp = String.fromCodePoint(MARKS[key]);
    var any = false, all = true;
    segment(text).forEach(function (g) {
      if (/^\s+$/.test(g)) return;
      any = true;
      if (Array.from(g).indexOf(cp) === -1) all = false;
    });
    return any && all;
  }

  function respaceText(text, n) {
    return String(text).replace(/[ \t\u00a0]{1,}/g, new Array(n + 1).join(' '));
  }

  function escHtml(s) {
    return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  }

  function span(hex, inner) {
    return '<span style="color: ' + hex + ';">' + inner + '</span>';
  }

  /* one line of text -> stepped spans. perLetter puts one span per glyph;
     otherwise the run is clustered across `steps` stops (5 by default).
     spaces ride inside a cluster but never get their own per-letter span. */
  function gradientLine(line, ramp, perLetter, steps) {
    var chars = Array.from(line);
    var visible = chars.filter(function (c) { return !isWs(c); }).length;
    if (!visible) return escHtml(line);

    var per = perLetter == null ? visible <= 28 : !!perLetter;
    var out = '';

    if (per) {
      var stops = rampStops(ramp, visible), k = 0;
      chars.forEach(function (ch) {
        if (isWs(ch)) { out += ch; return; }
        out += span(stops[k], escHtml(ch));
        k++;
      });
      return out;
    }

    var m = Math.min(steps || (ramp.length >= 3 ? ramp.length : 5), visible);
    var groups = rampStops(ramp, m);
    var sizes = distribute(visible, m);
    var gi = 0, used = 0, open = false;

    chars.forEach(function (ch) {
      if (!isWs(ch) && used >= sizes[gi]) {
        if (open) { out += '</span>'; open = false; }
        gi = Math.min(gi + 1, m - 1);
        used = 0;
      }
      if (!open) { out += '<span style="color: ' + groups[gi] + ';">'; open = true; }
      out += escHtml(ch);
      if (!isWs(ch)) used++;
    });
    if (open) out += '</span>';
    return out;
  }

  /* every line resets its own gradient — never spread one across <br>s */
  function gradientHTML(text, ramp, opts) {
    opts = opts || {};
    return String(text).split(/\n/).map(function (line) {
      return gradientLine(line, ramp, opts.perLetter, opts.steps);
    }).join('<br>');
  }

  /* ------------------------------------------------------------ dom tools */

  function unwrap(el) {
    var parent = el.parentNode;
    if (!parent) return;
    while (el.firstChild) parent.insertBefore(el.firstChild, el);
    parent.removeChild(el);
  }

  function fragText(node) {
    var out = '';
    Array.prototype.forEach.call(node.childNodes, function (n) {
      if (n.nodeType === 3) { out += n.nodeValue; return; }
      if (n.nodeName === 'BR') { out += '\n'; return; }
      var block = /^(DIV|P|SECTION|LI|BLOCKQUOTE)$/.test(n.nodeName);
      if (block && out && out.slice(-1) !== '\n') out += '\n';
      out += fragText(n);
      if (block && out.slice(-1) !== '\n') out += '\n';
    });
    return out.replace(/\n+$/, '');
  }

  /* a range can begin and end in the middle of a text node, but every
     formatting pass below walks whole nodes. split the text at the boundaries
     first: the selection then covers complete nodes and nothing outside it is
     touched. */
  function isolateTextEdges(r) {
    if (!r || r.collapsed) return r;
    var sc = r.startContainer, ec = r.endContainer;
    if (sc === ec && sc.nodeType === 3) {
      var mid = sc.splitText(r.startOffset);
      mid.splitText(r.endOffset - r.startOffset);
      r.setStart(mid, 0);
      r.setEnd(mid, mid.nodeValue.length);
      return r;
    }
    if (sc.nodeType === 3 && r.startOffset > 0) {
      r.setStart(sc.splitText(r.startOffset), 0);
    }
    ec = r.endContainer;
    if (ec.nodeType === 3 && r.endOffset < ec.nodeValue.length) {
      ec.splitText(r.endOffset);
      r.setEnd(ec, ec.nodeValue.length);
    }
    return r;
  }

  function selectContents(el) {
    var sel = window.getSelection();
    var r = document.createRange();
    r.selectNodeContents(el);
    sel.removeAllRanges();
    sel.addRange(r);
  }

  function textNodesIn(root) {
    var walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, null);
    var out = [], n;
    while ((n = walker.nextNode())) out.push(n);
    return out;
  }

  /* wrap the current selection in a fresh element, returning it, so the
     selection can be re-established around the same run for stacked marks */
  function wrapSelection(range, makeEl) {
    var frag = range.extractContents();
    var el = makeEl();
    el.appendChild(frag);
    range.insertNode(el);
    return el;
  }

  /* the html box is editable, so treat whatever lands there as input: keep
     the tags tumblr actually honours, strip handlers and javascript: urls,
     normalise span colour, unwrap anything else but keep its text */
  /* strike is tumblr's own strikethrough tag; s is what its editor sometimes
     hands back when a post is pasted in again. both have to survive export. */
  var ALLOWED_TAGS = { B: 1, STRONG: 1, I: 1, EM: 1, SMALL: 1, A: 1, BR: 1, SPAN: 1, U: 1, STRIKE: 1, S: 1, BLOCKQUOTE: 1 };
  /* dropped whole, contents and all — unwrapping a script would print its code */
  var DROPPED_TAGS = { SCRIPT: 1, STYLE: 1, IFRAME: 1, OBJECT: 1, EMBED: 1, META: 1, LINK: 1, TEMPLATE: 1 };

  var NAMED_COLOURS = {
    black: '#000000', silver: '#c0c0c0', gray: '#808080', grey: '#808080',
    white: '#ffffff', maroon: '#800000', red: '#ff0000', purple: '#800080',
    fuchsia: '#ff00ff', magenta: '#ff00ff', green: '#008000', lime: '#00ff00',
    olive: '#808000', yellow: '#ffff00', navy: '#000080', blue: '#0000ff',
    teal: '#008080', aqua: '#00ffff', cyan: '#00ffff', orange: '#ffa500',
    pink: '#ffc0cb', brown: '#a52a2a', gold: '#ffd700', beige: '#f5f5dc',
    ivory: '#fffff0', coral: '#ff7f50', salmon: '#fa8072', tan: '#d2b48c'
  };

  /* pull text colour out of a style attribute by exact property name. a bare
     /color\s*:/ match also fires inside background-color, which quietly
     repainted runs that were only ever shaded. */
  function parseColor(style) {
    if (!style) return null;
    var decls = String(style).split(';');
    for (var i = 0; i < decls.length; i++) {
      var at = decls[i].indexOf(':');
      if (at < 0) continue;
      if (decls[i].slice(0, at).trim().toLowerCase() !== 'color') continue;
      var val = decls[i].slice(at + 1).trim().toLowerCase();
      var hex = checkHex(val);
      if (hex) return hex;
      var m = val.match(/^rgba?\(([^)]+)\)$/);
      if (m) {
        var parts = m[1].split(/[,/\s]+/).filter(function (x) { return x !== ''; });
        var rgb = parts.slice(0, 3).map(function (x) {
          return x.charAt(x.length - 1) === '%' ? parseFloat(x) * 2.55 : parseFloat(x);
        });
        if (rgb.length === 3 && rgb.every(function (v) { return isFinite(v); })) return rgbToHex(rgb);
      }
      if (NAMED_COLOURS[val]) return NAMED_COLOURS[val];
    }
    return null;
  }

  /* hrefs come back in from tumblr and get typed into the link prompt by hand,
     so only schemes that cannot execute survive. controls are stripped before
     the test: 'jav&#x09;ascript:' and '\x01javascript:' both clear a plain
     regex and then resolve as javascript: anyway. */
  function safeHref(value) {
    var raw = String(value == null ? '' : value).trim();
    var probe = raw.replace(/[\u0000-\u0020\u007f]+/g, '').toLowerCase();
    if (!probe) return null;
    if (/^(https?:|mailto:)/.test(probe)) return raw;
    if (/^[\/#?]/.test(probe)) return raw;
    if (probe.indexOf(':') === -1 && /^[a-z0-9._~%\/-]+$/i.test(probe)) return raw;
    return null;
  }

  function scrubAttrs(src, dest) {
    Array.prototype.slice.call(src.attributes).forEach(function (a) {
      var name = a.name.toLowerCase();
      if (src.nodeName === 'SPAN' && name === 'style') {
        var colour = parseColor(a.value);
        if (colour) dest.setAttribute('style', 'color: ' + colour + ';');
        return;
      }
      if (src.nodeName === 'A' && name === 'href') {
        var href = safeHref(a.value);
        if (href) dest.setAttribute('href', href);
        return;
      }
      /* class never survives: pad content that inherits an app class ('.modal'
         is a full-viewport overlay) is a styling weapon, not formatting */
    });
  }

  /* rebuild rather than scrub in place: unwrapping a node mid-iteration used to
     promote its children past the clean pass, so one wrapper tag smuggled any
     handler or dropped tag straight through */
  function sanitizeChildren(src, dest) {
    for (var n = src.firstChild; n; n = n.nextSibling) {
      if (n.nodeType === 3) {
        dest.appendChild(document.createTextNode(n.nodeValue));
        continue;
      }
      if (n.nodeType !== 1) continue;
      if (DROPPED_TAGS[n.nodeName]) continue;

      var kids = document.createDocumentFragment();
      sanitizeChildren(n, kids);

      if (!ALLOWED_TAGS[n.nodeName]) {
        dest.appendChild(kids);
        continue;
      }

      var el = document.createElement(n.nodeName.toLowerCase());
      scrubAttrs(n, el);
      el.appendChild(kids);
      dest.appendChild(el);
    }
  }

  function sanitizeHTML(html) {
    var doc = new DOMParser().parseFromString(String(html == null ? '' : html), 'text/html');
    var frag = document.createDocumentFragment();
    sanitizeChildren(doc.body, frag);
    var box = document.createElement('div');
    box.appendChild(frag);
    return box.innerHTML;
  }

  function fragHTML(frag) {
    var box = document.createElement('div');
    box.appendChild(frag.cloneNode(true));
    return box.innerHTML;
  }

  /* space runs are counted over flattened text, not per text node. a run split
     across two colour spans used to export as three plain spaces, which html
     renders as one — the gaps in a formatted post collapsed at every boundary. */
  function applySpaceRuns(root) {
    var nodes = textNodesIn(root);
    var slots = [], i;
    nodes.forEach(function (t) {
      var v = t.nodeValue.replace(/\u00a0/g, ' ').replace(/\t/g, ' ');
      t.nodeValue = v;
      for (i = 0; i < v.length; i++) slots.push({ t: t, ch: v.charAt(i) });
    });
    var at = 0;
    while (at < slots.length) {
      if (slots[at].ch !== ' ') { at++; continue; }
      var end = at;
      while (end < slots.length && slots[end].ch === ' ') end++;
      if (end - at >= 2) {
        /* n-1 nbsp then ONE ordinary space: all-nbsp glues the words and the
           browser then snaps them mid-word */
        for (var k = at; k < end - 1; k++) slots[k].ch = '\u00a0';
        slots[end - 1].ch = ' ';
      }
      at = end;
    }
    var cursor = 0;
    nodes.forEach(function (t) {
      var len = t.nodeValue.length, s = '';
      for (var n2 = 0; n2 < len; n2++) s += slots[cursor++].ch;
      t.nodeValue = s;
    });
  }

  /* the ×1/×2/×3 buttons: rebuild every run in these nodes to exactly n spaces,
     across node boundaries, instead of doubling each node's own run */
  function respaceNodes(nodes, n) {
    var slots = [], i;
    nodes.forEach(function (t) {
      var v = t.nodeValue;
      for (i = 0; i < v.length; i++) slots.push({ t: t, ch: v.charAt(i) });
    });
    function isSp(c) { return c === ' ' || c === '\t' || c === '\u00a0'; }
    var at = 0;
    while (at < slots.length) {
      if (!isSp(slots[at].ch)) { at++; continue; }
      var end = at;
      while (end < slots.length && isSp(slots[end].ch)) end++;
      /* the run becomes exactly n spaces, so a single space can widen and a
         triple can narrow — the replacement rides on the run's first slot */
      slots[at].ch = new Array(n + 1).join(' ');
      for (var k = at + 1; k < end; k++) slots[k].ch = '';
      at = end;
    }
    var groups = [];
    slots.forEach(function (s) {
      if (!groups.length || groups[groups.length - 1].t !== s.t) groups.push({ t: s.t, out: '' });
      groups[groups.length - 1].out += s.ch;
    });
    groups.forEach(function (g) { g.t.nodeValue = g.out; });
  }

  function textNodesInRange(r) {
    if (!r) return [];
    if (r.commonAncestorContainer.nodeType === 3) return [r.commonAncestorContainer];
    var out = [], tw = document.createTreeWalker(r.commonAncestorContainer, NodeFilter.SHOW_TEXT, null), n;
    while ((n = tw.nextNode())) { if (r.intersectsNode(n)) out.push(n); }
    return out;
  }

  function normalizeHTML(html) {
    var doc = new DOMParser().parseFromString('<div id="tsroot">' + html + '</div>', 'text/html');
    var root = doc.getElementById('tsroot');
    if (!root) return '';

    /* block wrappers become line breaks — tumblr wants <br>, not <div>.
       blockquote is the exception: it is a tumblr tag in its own right, so it
       goes out whole */
    Array.prototype.forEach.call(root.querySelectorAll('div,p,section,li,ul,ol'), function (b) {
      if (b.previousSibling) b.parentNode.insertBefore(doc.createElement('br'), b);
      while (b.firstChild) b.parentNode.insertBefore(b.firstChild, b);
      b.remove();
    });

    /* Enter in a pre-wrap editable inserts a literal newline character, not a
       <br> — so the pad showed the break and the export silently ate it. */
    textNodesIn(root).forEach(function (t) {
      if (t.nodeValue.indexOf('\n') === -1) return;
      var parts = t.nodeValue.split('\n');
      var frag = doc.createDocumentFragment();
      parts.forEach(function (part, i) {
        if (i) frag.appendChild(doc.createElement('br'));
        if (part) frag.appendChild(doc.createTextNode(part));
      });
      t.parentNode.replaceChild(frag, t);
    });

    /* the export path obeys the same allowlist as the html pane, so nothing
       pasted in or typed into the link prompt can carry a handler or scheme
       out to tumblr */
    var kept = document.createDocumentFragment();
    sanitizeChildren(root, kept);
    var clean = document.createElement('div');
    clean.appendChild(kept);

    applySpaceRuns(clean);

    /* a span with no text colour is wrapping noise on the way out; one that
       only wraps a break is an empty run that tumblr may keep */
    Array.prototype.forEach.call(clean.querySelectorAll('span'), function (s) {
      if ((s.getAttribute('style') || '').indexOf('color') === -1) { unwrap(s); return; }
      if (!s.textContent.trim()) {
        /* keep whatever is inside (a break, an image), lose the empty shell */
        while (s.firstChild) s.parentNode.insertBefore(s.firstChild, s);
        s.remove();
      }
    });

    /* per-letter gradients emit one span per glyph; adjacent spans with the
       same colour are one run, and shipping them split bloats the post */
    Array.prototype.forEach.call(clean.querySelectorAll('span'), function (s) {
      if (!s.parentNode) return;
      var next = s.nextSibling;
      while (next && next.nodeType === 1 && next.nodeName === 'SPAN' &&
             next.getAttribute('style') === s.getAttribute('style')) {
        while (next.firstChild) s.appendChild(next.firstChild);
        var after = next.nextSibling;
        next.remove();
        next = after;
      }
    });

    Array.prototype.forEach.call(clean.querySelectorAll('b,i,strong,em,small,a,span,blockquote'), function (el) {
      if (!el.textContent.trim() && !el.querySelector('*')) el.remove();
    });

    var out = clean.innerHTML
      .replace(/^(\s*<br>\s*)+/, '')
      .replace(/(\s*<br>\s*)+$/, '')
      .replace(/\s*\n\s*/g, ' ')
      .trim();
    return out.replace(/\u00a0/g, '&nbsp;').replace(/(&nbsp;)+$/, '');
  }

  /* --------------------------------------------------------------- state */

  /* the four rungs are positional, not decorative: 01 palest runs the small
     marks and apostrophes, 02 body is running prose, 03 emphasis carries the
     lines that need weight, 04 weight is the darkest and reads near-invisible
     on a dark dash — deliberate house style, not a bug. */
  var ROLES = ['palest', 'body', 'emphasis', 'weight'];

  var SEED = [
    { id: 'juniper', name: 'juniper', slug: 'erotiyk', ramp: ['#c7acc3', '#a2709b', '#874f7e', '#510d44'] },
    { id: 'anastasia', name: 'anastasia', slug: 'dytzies', ramp: ['#ba979a', '#a0747a', '#85535a', '#6e2f37'] },
    { id: 'jonah', name: 'jonah', slug: 'wrekdt', ramp: ['#debc67', '#a05e33', '#812f19', '#630000'] },
    /* dez is deliberately not a ladder — four job colours: cream decorates,
       silver is prose, acid green carries names and bolds, oxblood is the floor */
    { id: 'dez', name: 'dez', slug: 'iconik', ramp: ['#f8e4bb', '#9a9a9a', '#789422', '#730d11'] },
    { id: 'structural', name: 'structural', slug: 'greys', ramp: ['#b8b8b8', '#939393'] }
  ];

  /* palettes stored by an older build carried these placeholder ids; if that is
     all the browser has, take the new seed instead of stranding them */
  var LEGACY_IDS = ['riley', 'dez', 'ensane', 'cainiris'];

  var KEY = 'typesetter.palettes.v1';
  var VER_KEY = 'typesetter.seed.v1';
  /* bump whenever SEED gains or changes an entry: stored palettes from an older
     seed are merged up, so a browser that already saved a seed still gets the
     new muse without losing anything rowan added by hand */
  var SEED_VERSION = 2;
  var state = { palettes: load(), active: 'juniper', perLetter: null, theme: 'dark' };

  function cloneSeed() {
    return SEED.map(function (p) {
      return { id: p.id, name: p.name, slug: p.slug, ramp: p.ramp.slice() };
    });
  }

  function roleOf(pal, i) {
    return pal.ramp.length === ROLES.length ? ROLES[i] : '';
  }

  /* a stored palette is user data we did not write: a hand-edited or truncated
     entry used to throw before the UI existed, leaving a dead page. anything
     that cannot be drawn is dropped, and an empty result falls back to seed. */
  function tidyPalette(x) {
    if (!x || typeof x !== 'object') return null;
    var ramp = Array.isArray(x.ramp) ? x.ramp.map(checkHex).filter(Boolean) : [];
    if (typeof x.id !== 'string' || !x.id) return null;
    if (typeof x.name !== 'string' || !x.name) return null;
    if (!ramp.length) return null;
    return { id: x.id, name: x.name, slug: typeof x.slug === 'string' ? x.slug : '', ramp: ramp };
  }

  function load() {
    try {
      return loadStored();
    } catch (e) {
      return cloneSeed();
    }
  }

  function loadStored() {
    var parsed = null;
    try {
      var raw = localStorage.getItem(KEY);
      if (raw) parsed = JSON.parse(raw);
    } catch (e) { /* private mode, corrupt json — seed wins */ }

    if (!Array.isArray(parsed)) return cloneSeed();
    parsed = parsed.map(tidyPalette).filter(Boolean);
    if (!parsed.length) return cloneSeed();

    var onlyPlaceholders = parsed.every(function (x) {
      return LEGACY_IDS.indexOf(x.id) !== -1 || x.id === 'structural';
    });
    if (onlyPlaceholders) return cloneSeed();

    var seenVersion = 0;
    try { seenVersion = parseInt(localStorage.getItem(VER_KEY), 10) || 0; } catch (e) {}

    if (seenVersion < SEED_VERSION) {
      var have = {};
      parsed.forEach(function (x) { have[x.id] = true; });
      SEED.forEach(function (s) {
        if (!have[s.id]) parsed.push({ id: s.id, name: s.name, slug: s.slug, ramp: s.ramp.slice() });
      });
      try {
        localStorage.setItem(KEY, JSON.stringify(parsed));
        localStorage.setItem(VER_KEY, String(SEED_VERSION));
      } catch (e) {}
    }
    return parsed;
  }

  function save() {
    try {
      localStorage.setItem(KEY, JSON.stringify(state.palettes));
      localStorage.setItem(VER_KEY, String(SEED_VERSION));
      return true;
    } catch (e) {
      return false;
    }
  }

  function activePalette() {
    return state.palettes.filter(function (p) { return p.id === state.active; })[0] || state.palettes[0];
  }

  function rampOf(pal) {
    var ramp = pal.ramp.slice();
    return state.dir < 0 ? ramp.reverse() : ramp;
  }

  /* ------------------------------------------------------------------- ui */

  function init() {
    var pad = document.getElementById('pad');
    if (!pad) return;

    var outCount = document.getElementById('out-count');
    var htmlout = document.getElementById('htmlout');
    var preview = document.getElementById('preview');
    var dirBtn = document.getElementById('dir-btn');

    state.dir = 1;

    function openMuse() {
      var pal = activePalette();
      Array.prototype.forEach.call(document.querySelectorAll('.muse'), function (el) {
        el.classList.toggle('open', pal && el.dataset.id === pal.id);
      });
      dirBtn.textContent = state.dir < 0 ? '⇄ flipped' : '⇄';
      dirBtn.classList.toggle('on', state.dir < 0);
    }

    function renderPalettes() {
      var list = document.getElementById('palette-list');
      list.innerHTML = '';
      state.palettes.forEach(function (pal) {
        var wrap = document.createElement('div');
        wrap.className = 'muse';
        wrap.dataset.id = pal.id;

        var name = document.createElement('button');
        name.type = 'button';
        name.className = 'muse-name';
        name.innerHTML = '<span>' + escHtml(pal.name) + '</span><span class="slug">' + escHtml(pal.slug || '') + '</span>';
        name.addEventListener('mousedown', function (e) { e.preventDefault(); });
        name.addEventListener('click', function () {
          state.active = pal.id;
          openMuse();
        });

        var sw = document.createElement('div');
        sw.className = 'muse-swatches';
        (pal.ramp || []).forEach(function (hex) {
          var b = document.createElement('button');
          b.type = 'button';
          b.className = 'sw';
          var role = (pal.roles && pal.roles[pal.ramp.indexOf(hex)]) || '';
          b.setAttribute('aria-label', pal.name + ' ' + (role ? role + ' ' : '') + hex);
          b.title = pal.name + (role ? ' · ' + role : '') + ' · ' + hex;
          b.style.background = hex;
          var role = roleOf(pal, pal.ramp.indexOf(hex));
          b.title = (role ? role + ' · ' : '') + hex + ' — colour the selection';
          b.addEventListener('mousedown', function (e) { e.preventDefault(); });
          b.addEventListener('click', function () {
            state.active = pal.id;
            openMuse();
            colourSelection(hex);
          });
          sw.appendChild(b);
        });

        var g = document.createElement('button');
        g.type = 'button';
        g.className = 'sw-grad';
        g.textContent = 'grad';
        g.title = 'gradient the selection along this ramp';
        g.addEventListener('mousedown', function (e) { e.preventDefault(); });
        g.addEventListener('click', function () {
          state.active = pal.id;
          openMuse();
          doGradient();
        });
        sw.appendChild(g);

        wrap.appendChild(name);
        wrap.appendChild(sw);
        list.appendChild(wrap);
      });
      openMuse();
    }

    /* --- selection plumbing --- */
    function liveRange() {
      var sel = window.getSelection();
      if (!sel.rangeCount) return null;
      var r = sel.getRangeAt(0);
      if (r.collapsed) return null;
      if (!pad.contains(r.commonAncestorContainer)) return null;
      return r;
    }

    /* every pass that edits whole text nodes goes through this, so a partial
       highlight stays partial */
    function selectionRange() {
      var r = liveRange();
      return r ? isolateTextEdges(r) : null;
    }

    function colourSelection(hex) {
      var r = liveRange();
      if (!r) return flash('select some text first');
      var clean = checkHex(hex);
      var el = wrapSelection(r, function () {
        var s = document.createElement('span');
        s.setAttribute('style', 'color: ' + clean + ';');
        return s;
      });
      /* newest colour wins: drop colour spans that came along for the ride */
      Array.prototype.forEach.call(el.querySelectorAll('span'), function (s) {
        if ((s.getAttribute('style') || '').indexOf('color') !== -1) unwrap(s);
      });
      Array.prototype.forEach.call(el.querySelectorAll('.ts-run'), function (s) { unwrap(s); });
      /* if the selection WAS a whole colour run, the old span is now a shell
         around the new one — lift the new run out so spans don't nest */
      var p = el.parentNode;
      while (p && p !== pad && p.nodeType === 1 && /color/.test(p.getAttribute('style') || '')) {
        var carriesOther = Array.prototype.some.call(p.childNodes, function (n) {
          return n !== el && (n.nodeType !== 3 || n.nodeValue.trim() !== '');
        });
        if (carriesOther) break;
        unwrap(p);
        p = el.parentNode;
      }
      selectContents(el);
      sync();
    }

    function applyMarkSelection(key, remove) {
      var r = liveRange();
      if (!r) return flash('select some text first');
      var el = wrapSelection(r, function () {
        var s = document.createElement('span');
        s.className = 'ts-run';
        return s;
      });
      textNodesIn(el).forEach(function (t) {
        t.nodeValue = remove ? stripMark(t.nodeValue, key) : applyMark(t.nodeValue, key);
      });
      selectContents(el);
      sync();
    }

    function wrapInline(tag, attrs) {
      var r = liveRange();
      if (!r) return flash('select some text first');
      var el = wrapSelection(r, function () {
        return document.createElement(tag);
      });
      if (attrs) Object.keys(attrs).forEach(function (k) { el.setAttribute(k, attrs[k]); });
      selectContents(el);
      sync();
    }

    /* <small> nests, so wrapping on every press shrank the run by .85 each
       time and nothing could undo it. one press small, next press back. */
    /* both <small> and <strike> nest: wrapping on every press compounds, so the
       chip has to know whether the selection is already inside one */
    function toggleElement(tag, onMsg, offMsg) {
      var lower = tag.toLowerCase();
      var r = liveRange();
      if (!r) {
        /* bare caret: act on the word it sits in, the way ⌘U does */
        var sel = window.getSelection();
        if (!sel.rangeCount || !pad.contains(sel.getRangeAt(0).commonAncestorContainer)) {
          return flash('select some text first');
        }
        try {
          sel.modify('move', 'backward', 'word');
          sel.modify('extend', 'forward', 'word');
        } catch (e) { return flash('select the words first'); }
        r = liveRange();
        if (!r) return flash('select some text first');
      }

      var inside = false, node = r.commonAncestorContainer;
      while (node && node !== pad) {
        if (node.nodeType === 1 && node.nodeName === tag) { inside = true; break; }
        node = node.parentNode;
      }

      if (!inside) {
        var el = wrapSelection(r, function () { return document.createElement(lower); });
        selectContents(el);
        sync();
        flash(onMsg);
        return;
      }

      /* split the shells around the selection and drop the middle, so a partial
         selection only frees the words that were selected */
      var holder = wrapSelection(r, function () {
        var s = document.createElement('span');
        s.className = 'ts-run';
        return s;
      });

      var node2 = holder.parentNode, shells = [];
      while (node2 && node2 !== pad) {
        if (node2.nodeType === 1 && node2.nodeName === tag) shells.push(node2);
        node2 = node2.parentNode;
      }
      shells.reverse().forEach(function (A) {
        var head = document.createRange();
        head.setStart(A, 0);
        head.setEndBefore(holder);
        var headFrag = head.extractContents();
        if (headFrag.textContent || headFrag.querySelector('*')) {
          var hc = A.cloneNode(false);
          hc.appendChild(headFrag);
          A.parentNode.insertBefore(hc, A);
        }
        var tail = document.createRange();
        tail.setStartAfter(holder);
        tail.setEnd(A, A.childNodes.length);
        var tailFrag = tail.extractContents();
        if (tailFrag.textContent || tailFrag.querySelector('*')) {
          var tc = A.cloneNode(false);
          tc.appendChild(tailFrag);
          A.parentNode.insertBefore(tc, A.nextSibling);
        }
        unwrap(A);
      });

      /* extraction can leave an empty shell behind; it would still restyle the
         next character typed beside it */
      Array.prototype.forEach.call(pad.querySelectorAll(lower), function (s) {
        if (!s.textContent && !s.querySelector('*')) s.remove();
      });

      var kids = Array.prototype.slice.call(holder.childNodes);
      unwrap(holder);
      if (kids.length) {
        var back = document.createRange();
        back.setStartBefore(kids[0]);
        back.setEndAfter(kids[kids.length - 1]);
        var sel2 = window.getSelection();
        sel2.removeAllRanges();
        sel2.addRange(back);
      }
      sync();
      flash(offMsg);
    }

    function toggleSmall() { toggleElement('SMALL', 'small text', 'back to full size'); }
    function toggleStrike() { toggleElement('STRIKE', 'struck through', 'strike removed'); }

    /* blockquote is a block, so its chip works on paragraphs: the run of lines
       between solid enters (a blank line — two breaks with only whitespace
       between). it toggles on/off, and never nests. */

    /* length of a node in the flat stream: every character a text node holds,
       every <br> one newline */
    function flatLen(n) {
      if (n.nodeType === 3) return n.nodeValue.length;
      if (n.nodeName === 'BR') return 1;
      var t = 0;
      for (var i = 0; i < n.childNodes.length; i++) t += flatLen(n.childNodes[i]);
      return t;
    }

    function flatIndexAt(node, offset) {
      var out = null;
      (function walk(n, base) {
        if (out !== null) return;
        if (n === node) {
          if (n.nodeType === 3) { out = base + Math.min(offset, n.nodeValue.length); return; }
          var add = 0;
          for (var i = 0; i < offset && i < n.childNodes.length; i++) add += flatLen(n.childNodes[i]);
          out = base + add;
          return;
        }
        if (n.nodeType === 3 || n.nodeName === 'BR') return;
        var at = base;
        for (var j = 0; j < n.childNodes.length; j++) {
          walk(n.childNodes[j], at);
          if (out !== null) return;
          at += flatLen(n.childNodes[j]);
        }
      })(pad, 0);
      return out;
    }

    function pointAtFlat(idx) {
      var res = null;
      (function walk(n, base) {
        if (res) return;
        if (n.nodeType === 3) {
          if (idx <= base + n.nodeValue.length) { res = { node: n, offset: Math.max(0, idx - base) }; return; }
          return;
        }
        if (n.nodeName === 'BR') {
          if (idx <= base) { res = { node: n, before: true }; return; }
          return;
        }
        var at = base;
        for (var i = 0; i < n.childNodes.length; i++) {
          walk(n.childNodes[i], at);
          if (res) return;
          at += flatLen(n.childNodes[i]);
        }
      })(pad, 0);
      if (!res) res = { node: pad, offset: pad.childNodes.length };
      return res;
    }

    function flatStream() {
      var s = '';
      (function walk(n) {
        if (n.nodeType === 3) { s += n.nodeValue; return; }
        if (n.nodeName === 'BR') { s += '\n'; return; }
        for (var i = 0; i < n.childNodes.length; i++) walk(n.childNodes[i]);
      })(pad);
      return s;
    }

    function toggleBlockquote() {
      var sel = window.getSelection();
      if (!sel.rangeCount) return flash('select some text first');
      var r = sel.getRangeAt(0);
      if (!pad.contains(r.commonAncestorContainer) && r.commonAncestorContainer !== pad) {
        return flash('select some text first');
      }
      var flat = flatStream();
      var selStart = flatIndexAt(r.startContainer, r.startOffset);
      var selEnd = flatIndexAt(r.endContainer, r.endOffset);
      if (selStart == null || selEnd == null) return;
      if (selStart > selEnd) { var tmp = selStart; selStart = selEnd; selEnd = tmp; }

      /* paragraphs: the flat stream between solid enters, a maximal run of
         two or more breaks with only whitespace between them */
      var paras = [], prev = 0, i = 0;
      while (i < flat.length) {
        if (flat.charAt(i) === '\n') {
          var j = i + 1, end = i + 1, nl = 1;
          while (j < flat.length) {
            var c = flat.charAt(j);
            if (c === '\n') { nl++; end = j + 1; j++; }
            else if (c === ' ' || c === '\t' || c === '\u00a0') { j++; }
            else break;
          }
          if (nl >= 2) {
            paras.push({ a: prev, b: i });
            prev = end;
            i = end;
            continue;
          }
        }
        i++;
      }
      paras.push({ a: prev, b: flat.length });

      var touched = paras.filter(function (p) {
        if (selStart === selEnd) return p.a <= selStart && selStart <= p.b;
        return p.b > selStart && p.a < selEnd;
      }).filter(function (p) { return flat.slice(p.a, p.b).trim() !== ''; });
      if (!touched.length) return flash('nothing to quote here');

      var spanA = touched[0].a, spanB = touched[touched.length - 1].b;

      /* the blockquotes this selection is already in */
      var quotes = [], bqs = pad.querySelectorAll('blockquote');
      for (var k = 0; k < bqs.length; k++) {
        var bq = bqs[k], qa = flatIndexAt(bq, 0), qb = flatIndexAt(bq, bq.childNodes.length);
        if (qa == null || qb == null) continue;
        var hit = qa < spanB && qb > spanA;
        if (!hit && selStart === selEnd && qa <= selStart && selStart <= qb) hit = true;
        if (hit) quotes.push(bq);
      }

      if (quotes.length) {
        /* off: lift the paragraph back out of its quote */
        var first = null, last = null;
        quotes.forEach(function (q) {
          var p = q.parentNode;
          if (!p) return;
          while (q.firstChild) {
            var kid = q.firstChild;
            p.insertBefore(kid, q);
            if (!first) first = kid;
            last = kid;
          }
          p.removeChild(q);
        });
        if (first && last) {
          var back = document.createRange();
          back.setStartBefore(first);
          back.setEndAfter(last);
          sel.removeAllRanges();
          sel.addRange(back);
        }
        sync();
        return flash('blockquote removed');
      }

      var from = pointAtFlat(spanA), to = pointAtFlat(spanB);
      var pr = document.createRange();
      if (from.before) pr.setStartBefore(from.node); else pr.setStart(from.node, from.offset);
      if (to.before) pr.setEndBefore(to.node); else pr.setEnd(to.node, to.offset);
      var frag = pr.extractContents();
      if (!frag.textContent.trim() && !frag.querySelector('br')) return flash('nothing to quote here');
      var box = document.createElement('blockquote');
      box.appendChild(frag);
      pr.insertNode(box);
      selectContents(box);
      sync();
      flash('blockquote');
    }

    function doGradient() {
      var pal = activePalette();
      var r = selectionRange();
      if (!pal) return flash('no palette open');
      if (!r) return flash('select some text first');

      /* contain the work: wrap first, then split any colour run around the
         holder. unwrapping the shells wholesale repainted the whole run when
         only part of it was selected. */
      var holder = wrapSelection(r, function () {
        var s = document.createElement('span');
        s.className = 'ts-run';
        return s;
      });

      var shells = [], up = holder.parentNode;
      while (up && up !== pad) {
        if (up.nodeType === 1 && up.style && up.style.color) shells.push(up);
        up = up.parentNode;
      }
      shells.reverse().forEach(function (A) {
        var head = document.createRange();
        head.setStart(A, 0);
        head.setEndBefore(holder);
        var headFrag = head.extractContents();
        if (headFrag.textContent || headFrag.querySelector('*')) {
          var hc = A.cloneNode(false);
          hc.appendChild(headFrag);
          A.parentNode.insertBefore(hc, A);
        }
        var tail = document.createRange();
        tail.setStartAfter(holder);
        tail.setEnd(A, A.childNodes.length);
        var tailFrag = tail.extractContents();
        if (tailFrag.textContent || tailFrag.querySelector('*')) {
          var tc = A.cloneNode(false);
          tc.appendChild(tailFrag);
          A.parentNode.insertBefore(tc, A.nextSibling);
        }
        unwrap(A);
      });

      var nodes = textNodesIn(holder);
      var clusters = [];
      nodes.forEach(function (t) {
        segment(t.nodeValue).forEach(function (g) { clusters.push({ node: t, text: g }); });
      });

      var visible = clusters.filter(function (c) { return !/^\s+$/.test(c.text); }).length;
      if (!visible) { unwrap(holder); return flash('select some text first'); }

      var ramp = rampOf(pal);
      var per = state.perLetter == null ? visible <= 28 : !!state.perLetter;
      var stops = null, groupColours = null, sizes = null, m = 0;
      if (per) {
        stops = rampStops(ramp, visible);
      } else {
        m = Math.min(ramp.length >= 3 ? ramp.length : 5, visible);
        groupColours = rampStops(ramp, m);
        sizes = distribute(visible, m);
      }

      var seen = 0, gi = 0, used = 0;
      clusters.forEach(function (c) {
        var ws = /^\s+$/.test(c.text);
        if (per) {
          c.colour = ws ? null : stops[Math.min(seen, stops.length - 1)];
          if (!ws) seen++;
        } else {
          if (!ws && used >= sizes[gi]) { gi = Math.min(gi + 1, m - 1); used = 0; }
          c.colour = groupColours[gi];
          if (!ws) used++;
        }
      });

      var buckets = [];
      clusters.forEach(function (c) {
        var last = buckets[buckets.length - 1];
        if (!last || last.node !== c.node) buckets.push(last = { node: c.node, items: [] });
        last.items.push(c);
      });

      var painted = [];
      buckets.forEach(function (bucket) {
        var frag = document.createDocumentFragment();
        var openSpan = null, openColour = null;
        bucket.items.forEach(function (c) {
          if (!c.colour) {
            openSpan = null; openColour = null;
            frag.appendChild(document.createTextNode(c.text));
            return;
          }
          if (openColour !== c.colour) {
            openSpan = document.createElement('span');
            openSpan.setAttribute('style', 'color: ' + c.colour + ';');
            frag.appendChild(openSpan);
            openColour = c.colour;
          }
          openSpan.appendChild(document.createTextNode(c.text));
        });
        Array.prototype.forEach.call(frag.childNodes, function (n) { painted.push(n); });
        bucket.node.parentNode.replaceChild(frag, bucket.node);
      });

      unwrap(holder);

      if (painted.length) {
        var again = document.createRange();
        again.setStartBefore(painted[0]);
        again.setEndAfter(painted[painted.length - 1]);
        var sel = window.getSelection();
        sel.removeAllRanges();
        sel.addRange(again);
      }
      sync();
    }

    function respaceSelection(n) {
      var r = selectionRange();
      var nodes = r ? textNodesInRange(r) : textNodesIn(pad);
      if (!nodes.length) return flash('nothing to respace');
      var start = nodes[0], last = nodes[nodes.length - 1];
      respaceNodes(nodes, n);
      /* keep the selection so a second press works on the same words */
      var again = document.createRange();
      again.setStart(start, 0);
      again.setEnd(last, last.nodeValue.length);
      var sel = window.getSelection();
      sel.removeAllRanges();
      sel.addRange(again);
      sync();
      flash(r ? 'spaced ×' + n : 'every gap is now ×' + n);
    }

    function insertChar(ch) {
      var sel = window.getSelection();
      var inside = sel.rangeCount && pad.contains(sel.getRangeAt(0).commonAncestorContainer);
      if (!inside) return flash('put the cursor in the post first');
      document.execCommand('insertText', false, ch);
      sync();
    }

    /* a chip that takes focus strands a keyboard user on the button with the
       caret sitting in the pad; hand focus back after every toolbar action */
    document.querySelector('.toolbar').addEventListener('click', function (e) {
      if (!e.target.closest('button')) return;
      try { pad.focus({ preventScroll: true }); } catch (err) { pad.focus(); }
    });

    document.querySelectorAll('[data-space]').forEach(function (btn) {
      btn.addEventListener('mousedown', function (e) { e.preventDefault(); });
      btn.addEventListener('click', function () { respaceSelection(parseInt(btn.dataset.space, 10)); });
    });

    document.querySelectorAll('[data-insert]').forEach(function (btn) {
      btn.addEventListener('mousedown', function (e) { e.preventDefault(); });
      btn.addEventListener('click', function () { insertChar(btn.dataset.insert); });
    });

    /* strip colour from the selection: a colour span that straddles the
       selection gets split first, so the slice loses colour while the rest of
       the run keeps it. selection covering whole spans just unwraps them. */
    function clearColourSelection() {
      var r = liveRange();
      if (!r) {
        var n = 0;
        Array.prototype.forEach.call(pad.querySelectorAll('span'), function (s) {
          if (isColourEl(s)) { n++; unwrap(s); }
        });
        sync();
        flash(n ? 'colour cleared from the post' : 'nothing coloured here');
        return;
      }

      var holder = wrapSelection(r, function () {
        var s = document.createElement('span');
        s.className = 'ts-run';
        return s;
      });

      var node = holder.parentNode, ancestors = [];
      while (node && node !== pad) {
        if (isColourEl(node)) ancestors.push(node);
        node = node.parentNode;
      }
      ancestors.reverse().forEach(function (A) {
        var head = document.createRange();
        head.setStart(A, 0);
        head.setEndBefore(holder);
        var headFrag = head.extractContents();
        if (headFrag.childNodes.length) {
          var hc = A.cloneNode(false);
          hc.appendChild(headFrag);
          A.parentNode.insertBefore(hc, A);
        }
        var tail = document.createRange();
        tail.setStartAfter(holder);
        tail.setEnd(A, A.childNodes.length);
        var tailFrag = tail.extractContents();
        if (tailFrag.childNodes.length) {
          var tc = A.cloneNode(false);
          tc.appendChild(tailFrag);
          A.parentNode.insertBefore(tc, A.nextSibling);
        }
        if (isColourEl(A)) unwrap(A);
      });

      var removed = 0;
      Array.prototype.forEach.call(holder.querySelectorAll('span'), function (s) {
        if (isColourEl(s)) { removed++; unwrap(s); }
      });

      selectContents(holder);
      sync();
      flash(removed || ancestors.length ? 'colour cleared' : 'nothing coloured here');
    }

    /* ⌘U: toggle the underline mark on the selection, or on the word the
       caret sits in when nothing is selected */
    function toggleMarkSelection(key) {
      var sel = window.getSelection();
      var r = liveRange();
      if (!r) {
        if (!sel.rangeCount || !pad.contains(sel.getRangeAt(0).commonAncestorContainer)) {
          return flash('select some text first');
        }
        try {
          sel.modify('move', 'backward', 'word');
          sel.modify('extend', 'forward', 'word');
        } catch (e) { return flash('select the words first'); }
        r = liveRange();
        if (!r) return flash('select some text first');
      }
      applyMarkSelection(key, carriesMark(r.toString(), key));
    }

    function applyFontSelection(key) {
      var r = selectionRange();
      if (!r) return flash('select some text first');
      var font = key === 'plain' ? null : FONT_BY_KEY[key];
      if (key !== 'plain' && !font) return;

      /* style is converted, not stacked: going from serif to mono means plain
         first, otherwise the letters are not ascii and nothing matches */
      var plans = textNodesInRange(r).map(function (t) {
        var flat = plainText(t.nodeValue);
        return { t: t, next: font ? convertFont(flat, font) : flat };
      });
      if (!plans.length) return flash('select some text first');
      if (!plans.some(function (p) { return p.next !== p.t.nodeValue; })) {
        return flash(key === 'plain' ? 'no styled letters here' : 'already in that style');
      }

      var el = wrapSelection(r, function () {
        var s = document.createElement('span');
        s.className = 'ts-run';
        return s;
      });
      /* collapse any ts-run wrappers this one landed inside, so repeating the
         same font does not build a stack of nested spans */
      var up = el.parentNode;
      while (up && up !== pad && up.nodeType === 1 &&
             up.classList && up.classList.contains('ts-run')) {
        var higher = up.parentNode;
        unwrap(up);
        up = higher;
      }
      var changed = 0;
      textNodesIn(el).forEach(function (t) {
        var flat = plainText(t.nodeValue);
        var next = font ? convertFont(flat, font) : flat;
        if (next !== t.nodeValue) { changed++; t.nodeValue = next; }
      });
      if (!changed) { flash(key === 'plain' ? 'no styled letters here' : 'already in that style'); return; }
      selectContents(el);
      sync();
    }

    (function buildFontRow() {
      var row = document.getElementById('font-row');
      var plain = document.createElement('button');
      plain.type = 'button';
      plain.className = 'chip font';
      plain.textContent = 'plain';
      plain.title = 'turn styled letters back into ascii';
      plain.addEventListener('mousedown', function (e) { e.preventDefault(); });
      plain.addEventListener('click', function () { applyFontSelection('plain'); });
      row.appendChild(plain);
      FONTS.forEach(function (f) {
        var b = document.createElement('button');
        b.type = 'button';
        b.className = 'chip font';
        b.dataset.font = f.key;
        /* the button shows the style itself — a lowercase a and an uppercase
           A in its own glyphs — rather than a name */
        b.textContent = Array.from(f.lower)[0] + ' ' + Array.from(f.upper)[0];
        b.title = 'set the selection in this style';
        b.addEventListener('mousedown', function (e) { e.preventDefault(); });
        b.addEventListener('click', function () { applyFontSelection(f.key); });
        row.appendChild(b);
      });
    })();

    /* click a mark chip to lay it; alt-click the same chip to remove it.
       mousedown is swallowed so the button never steals the pad selection —
       without this, safari drops the range and every chip does nothing. */
    document.querySelectorAll('[data-mark]').forEach(function (btn) {
      btn.addEventListener('mousedown', function (e) { e.preventDefault(); });
      btn.addEventListener('click', function (e) {
        applyMarkSelection(btn.dataset.mark, e.altKey);
      });
    });

    document.getElementById('undo-btn').addEventListener('mousedown', function (e) { e.preventDefault(); });
    document.getElementById('redo-btn').addEventListener('mousedown', function (e) { e.preventDefault(); });
    document.getElementById('undo-btn').addEventListener('click', undoOne);
    document.getElementById('redo-btn').addEventListener('click', redoOne);

    var uncolourBtn = document.getElementById('uncolour-btn');
    uncolourBtn.addEventListener('mousedown', function (e) { e.preventDefault(); });
    uncolourBtn.addEventListener('click', clearColourSelection);

    document.querySelectorAll('[data-fmt]').forEach(function (btn) {
      btn.addEventListener('mousedown', function (e) { e.preventDefault(); });
      btn.addEventListener('click', function () {
        var f = btn.dataset.fmt;
        if (f === 'small') return toggleSmall();
        if (f === 'strike') return toggleStrike();
        if (f === 'blockquote') return toggleBlockquote();
        document.execCommand(f === 'bold' ? 'bold' : 'italic');
        sync();
      });
    });

    ['grad-btn', 'dir-btn', 'link-btn', 'strip-btn'].forEach(function (id) {
      document.getElementById(id).addEventListener('mousedown', function (e) { e.preventDefault(); });
    });
    document.getElementById('grad-btn').addEventListener('click', doGradient);

    dirBtn.addEventListener('click', function () {
      state.dir = state.dir < 0 ? 1 : -1;
      openMuse();
    });

    document.getElementById('link-btn').addEventListener('click', function () {
      var url = window.prompt('link target', 'https://');
      if (!url || url === 'https://') return;
      var href = safeHref(url);
      if (!href) return flash('only http, https, mailto or a relative link');
      wrapInline('a', { href: href });
    });

    document.getElementById('strip-btn').addEventListener('click', function () {
      textNodesIn(pad).forEach(function (t) { t.nodeValue = stripAllMarks(t.nodeValue); });
      sync();
    });

    /* --- enter = <br>, so the post serialises the way tumblr wants --- */
    pad.addEventListener('input', function () { sync(true); });
    pad.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' && !e.shiftKey) {
        e.preventDefault();
        document.execCommand('insertLineBreak');
      }
    });
    /* ⌘B / ⌘I stay native (execCommand keeps the typing state), ⌘U is ours
       because underline here is a combining character, not text-decoration */
    pad.addEventListener('keydown', function (e) {
      if (!(e.metaKey || e.ctrlKey) || e.altKey) return;
      var k = (e.key || '').toLowerCase();
      if (k === 'z') {
        e.preventDefault();
        if (e.shiftKey) redoOne(); else undoOne();
        return;
      }
      if (k === 'y') { e.preventDefault(); redoOne(); return; }
      if (k === 'b' || k === 'i') {
        e.preventDefault();
        document.execCommand(k === 'b' ? 'bold' : 'italic');
        sync();
      } else if (k === 'u') {
        e.preventDefault();
        toggleMarkSelection('lowline');
      }
    });

    /* copying straight out of a pre-wrap contenteditable hands the clipboard
       the on-screen line wrapping as literal newlines, which splits words when
       pasted. take the copy over: real text (no soft wraps) plus normalised
       html, so colour, marks and the extra spaces all survive. */
    /* cloneContents keeps the elements the range *crosses* but drops the ones
       it merely sits inside, so copying half a coloured run gave bare text.
       re-wrap the clone in copies of those ancestors, innermost first. */
    function cloneWithAncestors(r) {
      var frag = r.cloneContents();
      var chain = [], node = r.commonAncestorContainer;
      while (node && node !== pad) {
        if (node.nodeType === 1) chain.push(node);
        node = node.parentNode;
      }
      chain.forEach(function (anc) {
        if (!/^(SPAN|B|I|STRONG|EM|SMALL|A|U|STRIKE|S|BLOCKQUOTE)$/.test(anc.nodeName)) return;
        var shell = anc.cloneNode(false);
        shell.appendChild(frag);
        frag = document.createDocumentFragment();
        frag.appendChild(shell);
      });
      return frag;
    }

    function copyPayload() {
      var sel = window.getSelection();
      var r = sel.rangeCount ? sel.getRangeAt(0) : null;
      var frag;
      if (r && !r.collapsed && pad.contains(r.commonAncestorContainer)) {
        frag = cloneWithAncestors(r);
      } else {
        frag = document.createDocumentFragment();
        Array.prototype.forEach.call(pad.childNodes, function (n) {
          frag.appendChild(n.cloneNode(true));
        });
      }
      return { plain: fragText(frag), html: normalizeHTML(fragHTML(frag)) };
    }

    pad.addEventListener('copy', function (e) {
      var sel = window.getSelection();
      var r = sel.rangeCount ? sel.getRangeAt(0) : null;
      if (!r || r.collapsed || !pad.contains(r.commonAncestorContainer)) return;
      if (!e.clipboardData) return;
      var payload = copyPayload();
      if (!payload.plain.replace(/\s/g, '')) return;
      e.preventDefault();
      e.clipboardData.setData('text/plain', payload.plain);
      e.clipboardData.setData('text/html', payload.html);
    });

    pad.addEventListener('paste', function (e) {
      e.preventDefault();
      var text = (e.clipboardData || window.clipboardData).getData('text/plain');
      document.execCommand('insertText', false, text);
    });

    /* --- output --- */
    function currentHTML() { return normalizeHTML(pad.innerHTML); }

    /* the key carries the theme too: hashing html alone meant flipping the dash
       while the text stood still never rebuilt the preview iframe */
    var lastPreviewKey = null;
    function renderPreview(html) {
      var key = state.theme + '\n' + html;
      if (key === lastPreviewKey) return;
      lastPreviewKey = key;
      var face = '15px/1.55 "Helvetica Neue",HelveticaNeue,Helvetica,Arial,sans-serif';
      var css = state.theme === 'dark'
        ? 'body{margin:0;padding:24px 26px;background:#16181a;color:#d7d3cc;font:' + face + '}a{color:#a9b978}small{font-size:.85em}'
        : 'body{margin:0;padding:24px 26px;background:#fbfaf8;color:#1c1c1c;font:' + face + '}a{color:#8a5a00}small{font-size:.85em}';
      css += 'blockquote{margin:0 0 0 1em;padding-left:.9em;border-left:2px solid rgba(128,128,128,.35)}';
      preview.srcdoc = '<!doctype html><meta charset="utf-8"><style>' + css +
        'body{word-wrap:break-word}</style><body>' + (html || '<span style="color:#6d6a65;font-family:system-ui;font-size:12px">nothing yet</span>');
    }

    function render() {
      var html = currentHTML();
      /* never overwrite the box while rowan is typing in it */
      if (document.activeElement !== htmlout) htmlout.value = html;
      outCount.textContent = String(Array.from(html).length);
      var uBtn = document.getElementById('undo-btn');
      var rBtn = document.getElementById('redo-btn');
      if (uBtn && rBtn) {
        uBtn.disabled = hIndex <= 0;
        rBtn.disabled = hIndex >= historyStack.length - 1;
      }
      renderPreview(html);
    }

    /* ---- history ----
       the browser's own undo stack never sees our rewrites (colour, marks,
       spacing are custom DOM surgery), so it either skips them or eats your
       typing. keep our own states and drive ⌘Z / ⌘⇧Z from them. */
    var historyStack = [], hIndex = -1, lastPushAt = 0, coalesceStart = 0, lastPushWasTyping = false;

    function offsetIn(root, node, offset) {
      var total = 0, done = false;
      (function walk(n) {
        if (done || !n) return;
        if (n === node) {
          if (n.nodeType === 3) { total += Math.min(offset, n.nodeValue.length); }
          else { total += offset; }
          done = true;
          return;
        }
        if (n.nodeType === 3) { total += n.nodeValue.length; return; }
        for (var i = 0; i < n.childNodes.length && !done; i++) walk(n.childNodes[i]);
      })(root);
      return total;
    }

    function selectionOffsets() {
      var sel = window.getSelection();
      if (!sel.rangeCount) return null;
      var r = sel.getRangeAt(0);
      if (!pad.contains(r.commonAncestorContainer) && r.commonAncestorContainer !== pad) return null;
      return {
        start: offsetIn(pad, r.startContainer, r.startOffset),
        end: offsetIn(pad, r.endContainer, r.endOffset)
      };
    }

    function pointAt(total) {
      var seen = 0, found = null;
      (function walk(n) {
        if (found) return;
        if (n.nodeType === 3) {
          var len = n.nodeValue.length;
          if (total <= seen + len) { found = { node: n, offset: total - seen }; return; }
          seen += len;
          return;
        }
        for (var i = 0; i < n.childNodes.length && !found; i++) walk(n.childNodes[i]);
      })(pad);
      if (!found) {
        var last = pad.lastChild;
        found = last && last.nodeType === 3
          ? { node: last, offset: last.nodeValue.length }
          : { node: pad, offset: pad.childNodes.length };
      }
      return found;
    }

    function restoreOffsets(o) {
      if (!o) return;
      var a = pointAt(o.start), b = pointAt(o.end);
      try {
        var r = document.createRange();
        r.setStart(a.node, a.offset);
        r.setEnd(b.node, b.offset);
        window.getSelection().removeAllRanges();
        window.getSelection().addRange(r);
      } catch (e) { /* stale offsets after a big change — caret stays put */ }
    }

    /* `typing` is passed by the input handler only. Keying coalescing off the
       event instead of a clock keeps programmatic edits (clear, fonts, colour)
       as their own steps even if they land a millisecond after typing. */
    function pushHistory(typing) {
      var html = pad.innerHTML;
      if (hIndex >= 0 && historyStack[hIndex].html === html) { render(); return; }
      var now = Date.now();
      var coalesce = !!typing && lastPushWasTyping && hIndex >= 0 &&
        lastPushAt && (now - lastPushAt) < 500 &&
        coalesceStart && (now - coalesceStart) < 2000;
      if (coalesce) {
        historyStack[hIndex] = { html: html, sel: selectionOffsets() };
      } else {
        coalesceStart = now;
        historyStack = historyStack.slice(0, hIndex + 1);
        historyStack.push({ html: html, sel: selectionOffsets() });
        if (historyStack.length > 80) historyStack.shift();
        hIndex = historyStack.length - 1;
      }
      lastPushAt = now;
      lastPushWasTyping = !!typing;
      render();
    }

    function restoreState(st) {
      pad.innerHTML = st.html;
      lastPushAt = 0;
      lastPushWasTyping = false;
      render();
      restoreOffsets(st.sel);
    }

    function undoOne() {
      if (hIndex <= 0) return flash('nothing to undo');
      hIndex--;
      restoreState(historyStack[hIndex]);
    }

    function redoOne() {
      if (hIndex >= historyStack.length - 1) return flash('nothing to redo');
      hIndex++;
      restoreState(historyStack[hIndex]);
    }

    function sync(typing) { pushHistory(typing === true); }

    htmlout.addEventListener('input', function () {
      pad.innerHTML = sanitizeHTML(htmlout.value);
      lastPushAt = 0;
      sync(true);
    });

    document.getElementById('copy-btn').addEventListener('click', function () {
      copyText(currentHTML(), function (ok) {
        flash(ok ? 'html copied' : 'the browser blocked the clipboard — use save .txt');
      });
    });

    document.getElementById('save-btn').addEventListener('click', function () {
      var blob = new Blob([currentHTML()], { type: 'text/plain' });
      var a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = 'typesetter-post.txt';
      a.click();
      setTimeout(function () { URL.revokeObjectURL(a.href); }, 4000);
    });

    document.getElementById('clear-btn').addEventListener('click', function () {
      if (!pad.textContent.trim() || window.confirm('clear the pad?')) {
        pad.innerHTML = '';
        sync();
      }
    });

    document.getElementById('theme-btn').addEventListener('click', function (e) {
      state.theme = state.theme === 'dark' ? 'light' : 'dark';
      e.target.textContent = state.theme === 'dark' ? 'light dash' : 'dark dash';
      pad.classList.toggle('light', state.theme === 'light');
      sync();
    });

    (function wirePerLetter() {
      var btn = document.getElementById('perletter-btn');
      function paint() {
        var on = state.perLetter === true;
        btn.setAttribute('aria-pressed', on ? 'true' : 'false');
        btn.classList.toggle('on', on);
        btn.title = on
          ? 'gradient: one span per letter (click for clustered steps)'
          : 'gradient: clustered steps (click for per-letter)';
      }
      btn.addEventListener('mousedown', function (e) { e.preventDefault(); });
      btn.addEventListener('click', function () {
        state.perLetter = state.perLetter === true ? false : true;
        paint();
        flash(state.perLetter ? 'gradient: one span per letter' : 'gradient: clustered steps');
      });
      paint();
    })();

    document.querySelectorAll('.tab').forEach(function (tab) {
      tab.addEventListener('click', function () {
        document.querySelectorAll('.tab').forEach(function (t) {
          t.classList.toggle('on', t === tab);
          t.setAttribute('aria-selected', t === tab ? 'true' : 'false');
        });
        var isHtml = tab.dataset.pane === 'html';
        htmlout.hidden = !isHtml;
        preview.hidden = isHtml;
      });
    });

    /* --- palette editor --- */
    var modal = document.getElementById('editor');

    function renderEditor() {
      var list = document.getElementById('editor-list');
      list.innerHTML = '';
      state.palettes.forEach(function (pal) {
        var row = document.createElement('div');
        row.className = 'row-edit';

        var name = document.createElement('input');
        name.value = pal.name;
        name.setAttribute('aria-label', 'muse name');
        name.addEventListener('input', function () { pal.name = name.value; saveOrWarn(); renderPalettes(); });

        var ramp = document.createElement('input');
        ramp.value = pal.ramp.join(' ');
        ramp.setAttribute('aria-label', 'ramp hexes, palest to weight');
        ramp.title = 'ramp: ' + (pal.ramp.length === ROLES.length ? ROLES.join(' · ') : 'light → dark');
        ramp.addEventListener('input', function () {
          var parts = ramp.value.split(/[\s,]+/).filter(Boolean).map(function (h) {
            return checkHex(h) || null;
          });
          if (parts.length && parts.every(Boolean)) {
            ramp.classList.remove('bad');
            ramp.removeAttribute('aria-invalid');
            pal.ramp = parts;
            saveOrWarn(); renderStrip(); renderPalettes();
          } else {
            /* it used to look saved and then revert on reopen */
            ramp.classList.add('bad');
            ramp.setAttribute('aria-invalid', 'true');
          }
        });

        var del = document.createElement('button');
        del.type = 'button';
        del.className = 'mini danger';
        del.textContent = 'remove';
        del.addEventListener('click', function () {
          state.palettes = state.palettes.filter(function (p) { return p !== pal; });
          saveOrWarn(); renderEditor(); renderPalettes(); sync();
        });

        var strip = document.createElement('div');
        strip.className = 'swatch-mini';
        function renderStrip() {
          strip.innerHTML = '';
          pal.ramp.forEach(function (hex) {
            var i = document.createElement('i');
            i.style.background = hex;
            strip.appendChild(i);
          });
        }
        renderStrip();

        row.appendChild(name);
        row.appendChild(ramp);
        row.appendChild(del);
        row.appendChild(strip);
        list.appendChild(row);
      });
    }

    var modalOpener = null;
    function openEditor() {
      modalOpener = document.activeElement;
      renderEditor();
      modal.hidden = false;
      var first = modal.querySelector('input, button');
      if (first) first.focus();
    }
    function closeEditor() {
      modal.hidden = true;
      if (modalOpener && modalOpener.focus) modalOpener.focus();
      modalOpener = null;
    }
    document.getElementById('edit-palettes').addEventListener('click', openEditor);
    document.getElementById('editor-close').addEventListener('click', closeEditor);
    modal.addEventListener('click', function (e) { if (e.target === modal) closeEditor(); });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && !modal.hidden) { e.preventDefault(); closeEditor(); }
    });

    document.getElementById('add-muse').addEventListener('click', function () {
      state.palettes.push({ id: 'm' + Date.now().toString(36), name: 'new muse', slug: '', ramp: ['#b8b8b8', '#3e0000'] });
      saveOrWarn(); renderEditor(); renderPalettes();
    });

    document.getElementById('reset-palettes').addEventListener('click', function () {
      if (!window.confirm('reset palettes to the seed set?')) return;
      state.palettes = cloneSeed();
      saveOrWarn(); renderEditor(); renderPalettes(); sync();
    });

    document.getElementById('export-palettes').addEventListener('click', function () {
      var blob = new Blob([JSON.stringify(state.palettes, null, 2)], { type: 'application/json' });
      var a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = 'typesetter-palettes.json';
      a.click();
      setTimeout(function () { URL.revokeObjectURL(a.href); }, 4000);
    });

    document.getElementById('import-palettes').addEventListener('click', function () {
      document.getElementById('import-file').click();
    });
    document.getElementById('import-file').addEventListener('change', function (e) {
      var f = e.target.files && e.target.files[0];
      var input = e.target;
      /* the value sticks otherwise, so re-importing the same file fires nothing */
      setTimeout(function () { input.value = ''; }, 0);
      if (!f) return;
      var rd = new FileReader();
      rd.onload = function () {
        try {
          var parsed = JSON.parse(rd.result);
          if (!Array.isArray(parsed)) throw new Error('not an array');
          parsed = parsed.filter(function (p) {
            return p && p.name && Array.isArray(p.ramp) && p.ramp.length;
          }).map(function (p) {
            return { id: p.id || 'm' + Math.random().toString(36).slice(2, 8), name: p.name, slug: p.slug || '', ramp: p.ramp.map(function (h) { return checkHex(h) || '#b8b8b8'; }) };
          });
          if (!parsed.length) throw new Error('nothing usable');
          if (!window.confirm('replace all ' + state.palettes.length + ' palettes with these ' + parsed.length + '?')) {
            flash('import cancelled');
            return;
          }
          state.palettes = parsed;
          saveOrWarn(); renderPalettes(); sync();
          flash('palettes imported');
        } catch (err) { flash('bad json'); }
      };
      rd.readAsText(f);
    });

    /* --- bits --- */
    var flashEl = null;
    function flash(msg) {
      if (!flashEl) {
        flashEl = document.createElement('div');
        flashEl.className = 'flash';
        flashEl.setAttribute('role', 'status');
        flashEl.setAttribute('aria-live', 'polite');
        flashEl.style.cssText = 'position:fixed;left:50%;bottom:26px;transform:translateX(-50%);background:#11150f;border:1px solid #303726;color:#afb86b;font-family:"IBM Plex Mono",monospace;font-size:.66rem;letter-spacing:.08em;padding:.4rem .7rem;z-index:90';
        document.body.appendChild(flashEl);
      }
      flashEl.textContent = msg;
      flashEl.style.opacity = '1';
      clearTimeout(flash._t);
      flash._t = setTimeout(function () { flashEl.style.opacity = '0'; }, 1400);
    }

    function copyText(t, done) {
      function settle(ok) { if (done) done(ok); }
      function fallbackCopy() {
        var ta = document.createElement('textarea');
        ta.value = t;
        ta.style.cssText = 'position:fixed;left:-9999px;top:0';
        document.body.appendChild(ta);
        ta.select();
        var ok = false;
        try { ok = document.execCommand('copy'); } catch (e) { ok = false; }
        ta.remove();
        settle(ok);
      }
      if (navigator.clipboard && window.isSecureContext) {
        navigator.clipboard.writeText(t).then(function () { settle(true); }, fallbackCopy);
      } else {
        fallbackCopy();
      }
    }

    /* one place that knows saving can fail: a full quota used to lose edits in
       silence, which is the worst way to lose a palette you just wrote */
    function saveOrWarn() {
      if (save()) return true;
      flash('this browser refused to save the palettes');
      return false;
    }

    htmlout.hidden = true;
    renderPalettes();
    openMuse();
    sync();

    /* tests reach in through here rather than through the DOM */
    window.TS_UI = {
      pad: pad, sync: sync, colourSelection: colourSelection,
      applyMarkSelection: applyMarkSelection, doGradient: doGradient,
      wrapInline: wrapInline, applyFontSelection: applyFontSelection,
      respaceSelection: respaceSelection, insertChar: insertChar,
      clearColourSelection: clearColourSelection, toggleMarkSelection: toggleMarkSelection,
      toggleBlockquote: toggleBlockquote,
      copyPayload: copyPayload, undoOne: undoOne, redoOne: redoOne,
      historyDepth: function () { return historyStack.length; },
      currentHTML: currentHTML, state: state
    };
  }

  /* ------------------------------------------------------------------ api */

  var API = {
    MARKS: MARKS, MARK_CHARS: MARK_CHARS,
    applyMark: applyMark, stripMark: stripMark, stripAllMarks: stripAllMarks,
    hexToRgb: hexToRgb, checkHex: checkHex, rgbToHex: rgbToHex,
    rampStops: rampStops, distribute: distribute,
    gradientLine: gradientLine, gradientHTML: gradientHTML,
    FONTS: FONTS, FONT_BY_KEY: FONT_BY_KEY, convertFont: convertFont, plainText: plainText, respaceText: respaceText,
    segment: segment,
    carriesMark: carriesMark, isColourEl: isColourEl, fragHTML: fragHTML,
    normalizeHTML: normalizeHTML, fragText: fragText, escHtml: escHtml,
    sanitizeHTML: sanitizeHTML, parseColor: parseColor, safeHref: safeHref,
    tidyPalette: tidyPalette, respaceNodes: respaceNodes, applySpaceRuns: applySpaceRuns,
    SEED: SEED
  };
  if (typeof window !== 'undefined') window.TS = API;

  if (typeof module !== 'undefined' && module.exports) module.exports = API;
  if (typeof document !== 'undefined') {
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
    else init();
  }
})();
