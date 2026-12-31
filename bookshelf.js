// writing page: draws the posts as an ascii bookshelf.
// The .entry list in writing.html stays the source of truth: this reads titles and links from it,
// and style.css shows the plain list instead on narrow screens or without javascript.
(function () {
  var HOME = 'index.html';
  var INNER = 120;          // characters between the bookcase's side walls
  var WRAP = 26;            // longest title line on a book
  var STACK_COLS = [1, 43]; // left edge of the two book stacks on each shelf
  var SHELF_DECOR = [
    [{ name: 'guitar', col: 82 }, { name: 'camera', col: 98 }],
    [{ name: 'bowl', col: 86 }, { name: 'easel', col: 104 }]
  ];
  var TEXTURES = ['░░', '≡≡', '▒▒', '::', '║║', '··', '▓▓', '//'];
  var OFFSETS = [2, 0, 3, 1, 0, 2, 0, 1, 3];

  var GUITAR = [
    "      ▄▄      ", "     ▐██▌     ", "     ▐██▌     ", "      ▐▌      ", "      ▐▌      ", "      ▐▌      ", "      ▐▌      ",
    "    ▒▒▒▒▒▒    ", "   ▒▒▒▒▒▒▒▒   ", "   ▒▒▒()▒▒▒   ", "    ▒▒▒▒▒▒    ", "   ▒▒▒▒▒▒▒▒   ", "  ▒▒▒▒▒▒▒▒▒▒  ", "  ▒▒▒▒══▒▒▒▒  ", "   ▒▒▒▒▒▒▒▒   "
  ];
  function strum(art, neck, hole) {
    return art.map(function (line) { return line.replace('▐▌', neck).replace('()', hole); });
  }
  var DECOR = {
    guitar: { cls: 'bk', ms: 240, seq: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 2, 1, 2, 1, 0], frames: [GUITAR, strum(GUITAR, '▌▐', '{}'), strum(GUITAR, '▐▌', '()')] },
    camera: { cls: 'bk', ms: 700, seq: [0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 2, 0], frames: [
      ["   ┌──┐   ┌─────┐    ", "┌──┴──┴───┴─────┴───┐", "│ ██    .-----.   o │", "│      /  .-.  \\    │", "│░░░  |  ( o )  |   │", "│░░░   \\  `-'  /    │", "│       `-----'     │", "└───────────────────┘"],
      ["   ┌──┐   ┌─────┐    ", "┌──┴──┴───┴─────┴───┐", "│ ██    .-----.   o │", "│      /  .-.  \\    │", "│░░░  |  ( O )  |   │", "│░░░   \\  `-'  /    │", "│       `-----'     │", "└───────────────────┘"],
      ["   ┌──┐   ┌─────┐ \\|/", "┌──┴──┴───┴─────┴───┐", "│ ██    .-----.   * │", "│      /  .-.  \\    │", "│░░░  |  ( o )  |   │", "│░░░   \\  `-'  /    │", "│       `-----'     │", "└───────────────────┘"]
    ] },
    bowl: { cls: 'koi', ms: 1100, seq: [0, 1, 2, 1], frames: [
      ["    _________    ", "  .'~~~~~~~~~'.  ", " /   ><>       \\ ", "|         <><   |", " \\    ><>      / ", "  '.         .'  ", "    `-------'    "],
      ["    _________    ", "  .'~~~~~~~~~'.  ", " /    ><>      \\ ", "|        <><    |", " \\     ><>     / ", "  '.         .'  ", "    `-------'    "],
      ["    _________    ", "  .'~~~~~~~~~'.  ", " /     ><>  o  \\ ", "|       <><     |", " \\      ><>    / ", "  '.         .'  ", "    `-------'    "]
    ] },
    easel: { cls: 'bk', ms: 1600, seq: [0, 1, 2], frames: [
      ["   _________   ", "  |  ~   *  |  ", "  |   /\\    |  ", "  |  /  \\/\\ |  ", "  |_/______\\|  ", "  /|       |\\  ", " / |       | \\ ", "/  |       |  \\"],
      ["   _________   ", "  |   ~  o  |  ", "  |   /\\    |  ", "  |  /  \\/\\ |  ", "  |_/______\\|  ", "  /|       |\\  ", " / |       | \\ ", "/  |       |  \\"],
      ["   _________   ", "  | ~    +  |  ", "  |   /\\  ~ |  ", "  |  /  \\/\\ |  ", "  |_/______\\|  ", "  /|       |\\  ", " / |       | \\ ", "/  |       |  \\"]
    ] }
  };

  function cell(ch, cls, href, link, decor, drow) {
    return { ch: ch, cls: cls || '', href: href || '', link: Boolean(link), decor: decor || '', drow: drow || 0 };
  }
  function blankGrid(rows, width) {
    return Array.from({ length: rows }, function () {
      return Array.from({ length: width }, function () { return cell(' '); });
    });
  }
  function put(grid, row, col, text, cls, href, link, decor, drow) {
    Array.from(text).forEach(function (ch, k) {
      if (row < 0 || row >= grid.length || col + k >= grid[row].length) return;
      grid[row][col + k] = cell(ch, cls, href, link, decor, drow);
    });
  }
  function putDecor(grid, name, col) {
    var art = DECOR[name].frames[0];
    art.forEach(function (line, k) { put(grid, grid.length - art.length + k, col, line, DECOR[name].cls, '', false, name, k); });
  }
  function wrap(text, max) {
    return text.split(' ').reduce(function (lines, word) {
      var last = lines[lines.length - 1];
      if (last && (last + ' ' + word).length <= max) return lines.slice(0, -1).concat(last + ' ' + word);
      return lines.concat(word);
    }, []);
  }
  function bookArt(post, texture, offset) {
    var lines = wrap(post.title, WRAP);
    var width = Math.max.apply(null, lines.map(function (l) { return l.length; }));
    var bar = '─'.repeat(width + 2);
    return { lines: lines, width: width, offset: offset, texture: texture, height: lines.length + 2,
      top: '┌──┬' + bar + '┬──┐', bottom: '└──┴' + bar + '┴──┘' };
  }
  function drawBook(grid, topRow, post, art) {
    put(grid, topRow, art.offset, art.top, 'bk', post.href);
    art.lines.forEach(function (line, k) {
      var row = topRow + 1 + k;
      put(grid, row, art.offset, '│' + art.texture + '│ ' + ' '.repeat(art.width) + ' │' + art.texture + '│', 'bk', post.href);
      put(grid, row, art.offset + 5, line, '', post.href, true);
    });
    put(grid, topRow + art.height - 1, art.offset, art.bottom, 'bk', post.href);
  }
  function readPosts(main) {
    return Array.prototype.map.call(main.querySelectorAll('.entry h3 a'), function (link) {
      return { href: link.getAttribute('href'), title: link.textContent.trim() };
    }).filter(function (post) { return post.href && post.title; });
  }
  // newest first, split as evenly as possible over the four stacks (two per shelf)
  function splitIntoStacks(posts, stackCount) {
    var base = Math.floor(posts.length / stackCount);
    var extra = posts.length % stackCount;
    var start = 0;
    return Array.from({ length: stackCount }, function (_, k) {
      var size = base + (k < extra ? 1 : 0);
      var stack = posts.slice(start, start + size);
      start += size;
      return stack;
    });
  }
  function buildShelf(stackPosts, decor, startIndex) {
    var count = startIndex;
    var stacks = stackPosts.map(function (posts) {
      var items = posts.map(function (post) {
        var art = bookArt(post, TEXTURES[count % TEXTURES.length], OFFSETS[count % OFFSETS.length]);
        count += 1;
        return { post: post, art: art };
      });
      return { items: items, height: items.reduce(function (sum, item) { return sum + item.art.height; }, 0) };
    });
    var tallest = Math.max.apply(null, stacks.map(function (st) { return st.height; }).concat(
      decor.map(function (d) { return DECOR[d.name].frames[0].length; })));
    var grid = blankGrid(tallest + 1, INNER);
    stacks.forEach(function (st, k) {
      var row = grid.length - st.height;
      st.items.forEach(function (item) {
        drawBook(grid, row, item.post, Object.assign({}, item.art, { offset: item.art.offset + STACK_COLS[k] }));
        row += item.art.height;
      });
    });
    decor.forEach(function (d) { putDecor(grid, d.name, d.col); });
    return { grid: grid, count: count };
  }
  function textRow(text) { return Array.from(text).map(function (ch) { return cell(ch); }); }
  function board(left, right) { return textRow(left + '═'.repeat(INNER) + right); }
  function buildRows(posts) {
    var stacks = splitIntoStacks(posts, SHELF_DECOR.length * STACK_COLS.length);
    var rows = [board('╔', '╗')];
    var index = 0;
    SHELF_DECOR.forEach(function (decor, s) {
      var built = buildShelf(stacks.slice(s * STACK_COLS.length, (s + 1) * STACK_COLS.length), decor, index);
      built.grid.forEach(function (cells) { rows.push(textRow('║').concat(cells, textRow('║'))); });
      index = built.count;
      var last = s === SHELF_DECOR.length - 1;
      rows.push(board(last ? '╚' : '╠', last ? '╝' : '╣'));
    });
    return rows.concat([textRow(' ▀▀' + ' '.repeat(INNER - 4) + '▀▀ ')]);
  }

  function render(container, rows, posts) {
    var titles = posts.reduce(function (map, post) { map[post.href] = post.title; return map; }, {});
  var seen = {};
  rows.forEach(function (cells) {
    var line = document.createElement('div');
    var runs = cells.reduce(function (acc, c) {
      var last = acc[acc.length - 1];
      if (last && last.cls === c.cls && last.href === c.href && last.link === c.link && last.decor === c.decor) {
        return acc.slice(0, -1).concat(Object.assign({}, last, { text: last.text + c.ch }));
      }
      return acc.concat({ text: c.ch, cls: c.cls, href: c.href, link: c.link, decor: c.decor, drow: c.drow });
    }, []);
    runs.forEach(function (run) {
      var node;
      if (run.link) {
        node = document.createElement('a');
        node.href = run.href;
        node.textContent = run.text;
        if (seen[run.href]) { node.tabIndex = -1; node.setAttribute('aria-hidden', 'true'); }
        else { node.setAttribute('aria-label', titles[run.href]); seen[run.href] = true; }
      } else {
        node = document.createElement('span');
        node.setAttribute('aria-hidden', 'true');
        node.textContent = run.text;
        if (run.cls) node.className = run.cls;
        if (run.decor) { node.classList.add('decor'); node.dataset.decor = run.decor; node.dataset.drow = String(run.drow); }
      }
      if (run.href) node.dataset.href = run.href;
      line.appendChild(node);
    });
    container.appendChild(line);
  });

  }

  function wireUp(container) {
    function highlight(href) {
      container.querySelectorAll('[data-href]').forEach(function (node) { node.classList.toggle('on', node.dataset.href === href); });
    }
    function hrefOf(event) {
      var node = event.target.closest('[data-href]');
      return node ? node.dataset.href : '';
    }
    container.addEventListener('mouseover', function (event) { highlight(hrefOf(event)); });
    container.addEventListener('mouseleave', function () { highlight(''); });
    container.addEventListener('focusin', function (event) { highlight(hrefOf(event)); });
    container.addEventListener('focusout', function () { highlight(''); });
    container.addEventListener('click', function (event) {
      // easter egg: the koi bowl goes back to the pond on the home page
      if (event.target.closest('[data-decor="bowl"]')) { window.location.href = HOME; return; }
      var href = hrefOf(event);
      if (href && event.target.tagName !== 'A') window.location.href = href;
    });
  }

  function animate(container) {
  var motion = window.matchMedia('(prefers-reduced-motion: reduce)');
  var timers = [];
  function showFrame(name, frame) {
    container.querySelectorAll('[data-decor="' + name + '"]').forEach(function (node) {
      node.textContent = DECOR[name].frames[frame][Number(node.dataset.drow)];
    });
  }
  function startMotion() {
    Object.keys(DECOR).forEach(function (name, order) {
      var decor = DECOR[name];
      container.querySelectorAll('[data-decor="' + name + '"]').forEach(function (node) { node.classList.add('d' + (order % 3)); });
      if (!decor.ms) return;
      var step = 0;
      timers.push(setInterval(function () {
        step = (step + 1) % decor.seq.length;
        showFrame(name, decor.seq[step]);
      }, decor.ms));
    });
  }
  function stopMotion() {
    timers.forEach(clearInterval);
    timers = [];
    Object.keys(DECOR).forEach(function (name) { showFrame(name, 0); });
  }
  if (!motion.matches) startMotion();
  motion.addEventListener('change', function () { stopMotion(); if (!motion.matches) startMotion(); });
  }

  document.addEventListener('DOMContentLoaded', function () {
    var main = document.querySelector('main');
    var first = main && main.querySelector('.entry');
    var posts = main ? readPosts(main) : [];
    if (!first || !posts.length) return;

    var hint = document.createElement('p');
    hint.className = 'shelf-hint';
    hint.textContent = "a bookshelf of the reports i've written. pick one up to read it.";
    var container = document.createElement('div');
    container.className = 'case';
    container.setAttribute('role', 'group');
    container.setAttribute('aria-label', 'Bookshelf of posts');
    render(container, buildRows(posts), posts);
    wireUp(container);
    main.insertBefore(hint, first);
    main.insertBefore(container, first);
    main.classList.add('has-shelf');
    animate(container);
  });
})();
