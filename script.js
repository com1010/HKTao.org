/* Wrap every CJK run together with the punctuation immediately before and
   after it in <span class="zh">, so Chinese + adjacent punctuation render
   exactly 4px (3pt) smaller than the surrounding English text and never bold. */
(function () {
  var CJK = /[\u3400-\u4DBF\u4E00-\u9FFF\uF900-\uFAFF]/;
  var PUNCT = /[\u3000-\u303F\uFF00-\uFFEF\u2018\u2019\u201C\u201D\u2014\u2013\u2026\u00B7\u00B7.,;:!?()\[\]'"\-]/;

  function tokenize(text) {
    var tokens = [], i = 0;
    while (i < text.length) {
      var ch = text[i];
      var type = CJK.test(ch) ? 'cjk' : (PUNCT.test(ch) ? 'punct' : 'other');
      var j = i + 1;
      while (j < text.length) {
        var t = CJK.test(text[j]) ? 'cjk' : (PUNCT.test(text[j]) ? 'punct' : 'other');
        if (t !== type) break;
        j++;
      }
      tokens.push({ type: type, value: text.slice(i, j) });
      i = j;
    }
    return tokens;
  }

  function escapeHtml(s) {
    return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  }

  function wrap(text) {
    var tokens = tokenize(text);
    for (var k = 0; k < tokens.length; k++) {
      if (tokens[k].type !== 'punct') continue;
      var prev = tokens[k - 1];
      var next = tokens[k + 1];
      var prevCJK = prev && (prev.type === 'cjk' || prev.zh);
      var nextCJK = next && next.type === 'cjk';
      if (prevCJK || nextCJK) tokens[k].zh = true;
    }
    var html = '', inSpan = false;
    for (var m = 0; m < tokens.length; m++) {
      var tok = tokens[m];
      var isZh = tok.type === 'cjk' || tok.zh;
      if (isZh && !inSpan) { html += '<span class="zh">'; inSpan = true; }
      if (!isZh && inSpan) { html += '</span>'; inSpan = false; }
      html += escapeHtml(tok.value);
    }
    if (inSpan) html += '</span>';
    return html;
  }

  function run() {
    var walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, {
      acceptNode: function (node) {
        if (!CJK.test(node.nodeValue)) return NodeFilter.FILTER_REJECT;
        var parent = node.parentElement;
        if (!parent || parent.closest('script, style, .no-zh')) return NodeFilter.FILTER_REJECT;
        return NodeFilter.FILTER_ACCEPT;
      }
    });
    var nodes = [];
    while (walker.nextNode()) nodes.push(walker.currentNode);
    nodes.forEach(function (node) {
      var frag = document.createRange().createContextualFragment(wrap(node.nodeValue));
      node.parentNode.replaceChild(frag, node);
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', run);
  } else {
    run();
  }
})();
