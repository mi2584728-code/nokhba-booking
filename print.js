/* Real page numbers for the printed reports.
   Chrome ignores counter(page) / counter(pages) outside @page margin boxes,
   which it doesn't support, so the report is measured and split into
   fixed-height pages here, each with its own "صفحة ن من م" line.

   The measuring happens inside a hidden iframe as wide as the paper's text
   area: the report pages have their own phone layout, and a phone screen is
   narrower than the paper, so measuring on screen would wrap everything the
   wrong way. */

(function () {
  var MM = 96 / 25.4;
  var SIZES = { A4: [210, 297], A5: [148, 210], A6: [105, 148] };
  var FOOT_H = 26;

  function text(el) {
    return el ? (el.textContent || '').replace(/\s+/g, ' ').trim() : '';
  }

  function geometry(sheet) {
    var spec = (sheet.getAttribute('data-print-page') || 'A4 14').split(/[\s:]+/);
    var key = (spec[0] || 'A4').toUpperCase();
    var size = SIZES[key];

    /* ورق مستمر (طابعة حرارية): مفيش صفحات ثابتة، فالتقسيم بيتوقف وCSS بيتصرف. */
    if (!size) return null;

    var margin = spec[1] ? parseFloat(spec[1]) : 14;
    return { w: size[0], h: size[1], m: margin };
  }

  function extraClasses(sheet) {
    return Array.prototype.filter.call(sheet.classList, function (name) {
      return name !== 'sheet';
    }).join(' ');
  }

  function frameDocument(width) {
    var frame = document.createElement('iframe');
    frame.setAttribute('aria-hidden', 'true');
    frame.setAttribute('tabindex', '-1');
    frame.style.cssText = 'position:fixed;top:0;left:0;width:' + width +
      'px;height:1400px;border:0;visibility:hidden;pointer-events:none;z-index:-1;';
    document.body.appendChild(frame);

    var doc = frame.contentDocument;
    doc.open();
    doc.write('<!doctype html><html lang="ar" dir="rtl"><head></head><body></body></html>');
    doc.close();

    var base = doc.createElement('base');
    base.href = window.location.href;
    doc.head.appendChild(base);

    var links = [];
    Array.prototype.forEach.call(document.querySelectorAll('link[rel="stylesheet"], style'), function (node) {
      var copy = node.cloneNode(true);
      doc.head.appendChild(copy);
      if (copy.tagName === 'LINK') links.push(copy);
    });

    var loaded = links.map(function (link) {
      if (link.sheet) return Promise.resolve();
      return new Promise(function (resolve) {
        link.addEventListener('load', resolve);
        link.addEventListener('error', resolve);
      });
    });

    var fonts = doc.fonts && doc.fonts.ready ? doc.fonts.ready : Promise.resolve();

    return Promise.all(loaded.concat([fonts])).then(function () {
      return { frame: frame, doc: doc };
    });
  }

  function paginate(sheet, doc, pageH, bodyH, width) {
    var host = doc.createElement('div');
    host.className = 'print-pages ' + extraClasses(sheet);
    host.style.cssText = 'position:static;left:auto;top:auto;visibility:visible;' +
      'width:' + width + 'px;font-size:12.5px;background:#fff;padding:0;border:0;';
    doc.body.appendChild(host);

    var title = text(sheet.querySelector('.report-title h1'));
    var centre = text(sheet.querySelector('.brandline strong'));
    var pages = [];
    var current = null;

    function newPage() {
      var page = doc.createElement('div');
      page.className = 'print-page';
      page.style.height = pageH + 'px';
      var body = doc.createElement('div');
      body.className = 'print-page-body';
      body.style.height = bodyH + 'px';
      page.appendChild(body);
      host.appendChild(page);
      current = { page: page, body: body };
      pages.push(current);
      if (pages.length > 1 && (title || centre)) {
        var cont = doc.createElement('div');
        cont.className = 'print-cont';
        var a = doc.createElement('span');
        a.textContent = title ? title + ' (تكملة)' : 'تكملة';
        var b = doc.createElement('span');
        b.textContent = centre;
        cont.appendChild(a);
        cont.appendChild(b);
        body.appendChild(cont);
      }
      return current;
    }

    function used() {
      var kids = current.body.children;
      if (!kids.length) return 0;
      var top = current.body.getBoundingClientRect().top;
      var last = kids[kids.length - 1].getBoundingClientRect();
      return last.bottom - top;
    }

    function fits() {
      return used() <= bodyH - 2;
    }

    function clean(node) {
      Array.prototype.forEach.call(node.querySelectorAll('.no-print'), function (el) {
        el.remove();
      });
      return node;
    }

    function place(el) {
      clean(el);
      current.body.appendChild(el);
      if (!fits()) {
        current.body.removeChild(el);
        newPage();
        current.body.appendChild(el);
      }
    }

    function openTable(source) {
      var table = doc.createElement('table');
      if (source.className) table.className = source.className;
      var head = source.querySelector('thead');
      if (head) table.appendChild(head.cloneNode(true));
      current.body.appendChild(table);
      return table;
    }

    function placeTable(source) {
      var rows = source.querySelectorAll('tbody > tr');
      if (!rows.length) {
        place(source.cloneNode(true));
        return;
      }
      clean(source);
      var table = openTable(source);
      var body = doc.createElement('tbody');
      table.appendChild(body);
      Array.prototype.forEach.call(rows, function (row) {
        var tr = row.cloneNode(true);
        body.appendChild(tr);
        if (fits()) return;
        body.removeChild(tr);
        if (!body.children.length) current.body.removeChild(table);
        newPage();
        table = openTable(source);
        body = doc.createElement('tbody');
        table.appendChild(body);
        body.appendChild(tr);
      });
    }

    newPage();

    var blocks = Array.prototype.filter.call(sheet.children, function (el) {
      return !el.classList.contains('no-print') && el.tagName !== 'SCRIPT';
    });

    blocks.forEach(function (block) {
      if (block.tagName === 'TABLE') {
        placeTable(block);
        return;
      }
      if (/^H[1-4]$/.test(block.tagName) && used() > bodyH - 90) {
        newPage();
      }
      place(block.cloneNode(true));
    });

    var total = pages.length;

    pages.forEach(function (p, i) {
      var foot = doc.createElement('div');
      foot.className = 'print-foot';
      foot.textContent = 'صفحة ' + (i + 1) + ' من ' + total + (centre ? ' · ' + centre : '');
      p.page.appendChild(foot);
    });

    return pages.map(function (p) {
      return p.page;
    });
  }


  /* ---------------- معاينة قبل الطباعة ----------------
     بدل ما زرار الطباعة يفتح نافذة المتصفح على طول، بنعرض الصفحات اللي هتتطبع
     بنفس ترتيبها ومقاسها، وبعدين الطباعة من جوه المعاينة. */

  function previewButton(host) {
    var bar = document.querySelector('.toolbar');
    if (!bar || document.getElementById('open-preview')) return;

    var button = document.createElement('button');
    button.type = 'button';
    button.id = 'open-preview';
    button.textContent = 'معاينة الطباعة';
    button.addEventListener('click', function () {
      openPreview();
    });
    bar.insertBefore(button, bar.firstChild);
  }

  function openPreview() {
    var pages = document.querySelectorAll('.print-pages .print-page');
    if (!pages.length) {
      window.print();
      return;
    }

    var old = document.getElementById('print-preview');
    if (old) old.remove();

    var overlay = document.createElement('div');
    overlay.id = 'print-preview';
    overlay.className = 'print-preview no-print';

    var bar = document.createElement('div');
    bar.className = 'print-preview-bar';

    var label = document.createElement('span');
    label.className = 'print-preview-count';
    label.textContent = pages.length === 1 ? 'صفحة واحدة' : pages.length + ' صفحات';

    var actions = document.createElement('div');
    actions.className = 'print-preview-actions';

    var print = document.createElement('button');
    print.type = 'button';
    print.id = 'preview-print';
    print.textContent = 'طباعة';
    print.addEventListener('click', function () {
      window.print();
    });

    var close = document.createElement('button');
    close.type = 'button';
    close.id = 'preview-close';
    close.textContent = 'رجوع';
    close.addEventListener('click', function () {
      overlay.remove();
      document.body.classList.remove('is-previewing');
    });

    actions.appendChild(print);
    actions.appendChild(close);
    bar.appendChild(label);
    bar.appendChild(actions);

    var body = document.createElement('div');
    body.className = 'print-preview-body';

    /* المعاينة بتترسم جوه iframe بعرض ورقة A4، لأن الصفحات ليها تخطيط موبايل
       مختلف عن اللي بيتطبع، ولازم اللي يتشاف هو اللي هيطلع في الورقة. */
    var first = pages[0];
    var pageW = first.offsetWidth;
    var pageH = parseFloat(first.style.height) || first.offsetHeight;
    var gap = 10;
    var totalH = pages.length * (pageH + gap);
    var available = Math.min(window.innerWidth, 720) - 24;
    var scale = Math.min(1, available / pageW);

    var holder = document.createElement('div');
    holder.className = 'preview-page';
    holder.style.width = Math.round(pageW * scale) + 'px';
    holder.style.height = Math.round(totalH * scale) + 'px';

    var frame = document.createElement('iframe');
    frame.setAttribute('title', 'معاينة الطباعة');
    frame.style.cssText = 'width:' + pageW + 'px;height:' + totalH + 'px;border:0;display:block;background:#fff;' +
      'transform:scale(' + scale + ');transform-origin:top right;';
    holder.appendChild(frame);

    body.appendChild(holder);
    overlay.appendChild(bar);
    overlay.appendChild(body);
    document.body.appendChild(overlay);
    document.body.classList.add('is-previewing');

    var doc = frame.contentDocument;
    doc.open();
    doc.write('<!doctype html><html lang="ar" dir="rtl"><head></head><body></body></html>');
    doc.close();

    var base = doc.createElement('base');
    base.href = window.location.href;
    doc.head.appendChild(base);

    Array.prototype.forEach.call(document.querySelectorAll('link[rel="stylesheet"], style'), function (node) {
      doc.head.appendChild(node.cloneNode(true));
    });

    doc.body.style.cssText = 'margin:0;padding:0;background:#fff;';

    Array.prototype.forEach.call(pages, function (page) {
      var clone = page.cloneNode(true);
      clone.style.width = pageW + 'px';
      clone.style.margin = '0 0 ' + gap + 'px';
      doc.body.appendChild(clone);
    });

    var srcCanvases = document.querySelectorAll('.print-pages canvas');
    var dstCanvases = doc.querySelectorAll('canvas');
    Array.prototype.forEach.call(dstCanvases, function (dst, i) {
      var src = srcCanvases[i];
      if (!src || !src.width || !src.height) return;
      dst.width = src.width;
      dst.height = src.height;
      var ctx = dst.getContext('2d');
      if (ctx) ctx.drawImage(src, 0, 0);
    });

  }

  function start() {
    var sheet = document.querySelector('.sheet');
    if (!sheet) return;

    var host = null;
    var timer = null;
    var token = 0;

    function clear() {
      if (host) host.remove();
      host = null;
      document.body.classList.remove('is-paged');
    }

    function refresh() {
      timer = null;
      var mine = ++token;
      var g = geometry(sheet);
      if (!g) {
        clear();
        return;
      }
      var width = Math.round((g.w - g.m * 2) * MM);
      var pageH = Math.round((g.h - g.m * 2) * MM) - 8;
      var bodyH = pageH - FOOT_H;

      frameDocument(width).then(function (ready) {
        var pages;
        try {
          pages = paginate(sheet, ready.doc, pageH, bodyH, width);
        } finally {
          ready.frame.remove();
        }
        if (mine !== token) return;
        clear();
        var box = document.createElement('div');
        var extra = extraClasses(sheet);
        box.className = extra ? 'print-pages ' + extra : 'print-pages';
        box.setAttribute('aria-hidden', 'true');
        box.style.width = width + 'px';
        pages.forEach(function (page) {
          box.appendChild(document.adoptNode(page));
        });

        /* A canvas copies as an empty box, so the drawn QR has to be painted across. */
        var srcCanvases = sheet.querySelectorAll('canvas');
        var dstCanvases = box.querySelectorAll('canvas');
        Array.prototype.forEach.call(dstCanvases, function (dst, i) {
          var src = srcCanvases[i];
          if (!src || !src.width || !src.height) return;
          dst.width = src.width;
          dst.height = src.height;
          var ctx = dst.getContext('2d');
          if (ctx) ctx.drawImage(src, 0, 0);
        });

            document.body.appendChild(box);
        host = box;
        document.body.classList.add('is-paged');
        previewButton(box);
      }).catch(function (error) {
        clear();
        if (window.console) console.error('print pagination failed', error);
      });
    }

    function schedule() {
      if (timer) clearTimeout(timer);
      timer = setTimeout(refresh, 200);
    }

    refresh();

    window.printPagesRefresh = refresh;

    /* Reports re-render in place (a month switch, a filter), so the pages are
       rebuilt whenever the sheet changes. */
    if (window.MutationObserver) {
      new MutationObserver(schedule).observe(sheet, {
        childList: true,
        subtree: true,
        characterData: true
      });
    }
  }

  if (document.readyState === 'complete') {
    start();
  } else {
    window.addEventListener('load', start);
  }
})();
