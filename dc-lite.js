/* dc-lite.js
   A small runtime for the wedding site pages. Each page keeps its markup in a
   <template id="dc-tpl"> and its logic in a Component class.
   Template syntax: {{path}} holes, <sc-if value="{{x}}">, <sc-for list="{{xs}}" as="x">,
   and onClick / onChange / onKeyDown handlers bound to functions from renderVals(). */
(function () {
  'use strict';

  function DCLogic(props) {
    this.props = props || {};
    this.state = {};
  }
  DCLogic.prototype.setState = function (patch, cb) {
    var next = typeof patch === 'function' ? patch(this.state, this.props) : patch;
    if (next) this.state = Object.assign({}, this.state, next);
    schedule(this, cb);
  };
  DCLogic.prototype.forceUpdate = function (cb) { schedule(this, cb); };
  window.DCLogic = DCLogic;

  var pending = false;
  var callbacks = [];
  var mounted = null;

  function schedule(inst, cb) {
    if (cb) callbacks.push(cb);
    if (!mounted || mounted.inst !== inst || pending) return;
    pending = true;
    Promise.resolve().then(function () {
      pending = false;
      draw();
      var cbs = callbacks; callbacks = [];
      cbs.forEach(function (f) { try { f(); } catch (e) { console.error(e); } });
    });
  }

  // ---- holes ----
  var WHOLE = /^\s*\{\{\s*([^}]+?)\s*\}\}\s*$/;
  var ANY = /\{\{\s*([^}]+?)\s*\}\}/g;

  function lookup(expr, scope) {
    if (expr === 'true') return true;
    if (expr === 'false') return false;
    if (expr === 'null') return null;
    if (/^-?\d+(\.\d+)?$/.test(expr)) return Number(expr);
    var q = expr.match(/^(['"])(.*)\1$/);
    if (q) return q[2];
    var parts = expr.split('.');
    var v = scope;
    for (var i = 0; i < parts.length; i++) {
      if (v === null || v === undefined) return undefined;
      v = v[parts[i]];
    }
    return v;
  }
  function interp(str, scope) {
    return str.replace(ANY, function (_, e) {
      var v = lookup(e, scope);
      return v === null || v === undefined ? '' : String(v);
    });
  }
  function child(scope, extra) {
    var s = Object.create(scope);
    for (var k in extra) s[k] = extra[k];
    return s;
  }

  // ---- render template nodes to fresh DOM nodes ----
  var EVENTS = { onclick: 'click', onchange: 'change', onkeydown: 'keydown', oninput: 'input', onsubmit: 'submit' };
  var BOOL_PROPS = { checked: 1, disabled: 1, selected: 1, readonly: 1, required: 1, multiple: 1, open: 1, autofocus: 1 };

  function renderList(nodes, scope, out) {
    for (var i = 0; i < nodes.length; i++) renderNode(nodes[i], scope, out);
    return out;
  }
  function renderNode(n, scope, out) {
    if (n.nodeType === 3) { out.push(document.createTextNode(interp(n.data, scope))); return; }
    if (n.nodeType !== 1) return;
    var tag = n.localName;
    if (tag === 'sc-if') {
      var m = (n.getAttribute('value') || '').match(WHOLE);
      if (m && lookup(m[1], scope)) renderList(n.childNodes, scope, out);
      return;
    }
    if (tag === 'sc-for') {
      var lm = (n.getAttribute('list') || '').match(WHOLE);
      var list = lm ? lookup(lm[1], scope) : null;
      var as = n.getAttribute('as') || 'item';
      if (list && list.length) {
        for (var j = 0; j < list.length; j++) {
          var ex = { $index: j }; ex[as] = list[j];
          renderList(n.childNodes, child(scope, ex), out);
        }
      }
      return;
    }
    var el = n.namespaceURI === 'http://www.w3.org/1999/xhtml'
      ? document.createElement(tag)
      : document.createElementNS(n.namespaceURI, n.nodeName);
    el.__dc = {};
    for (var a = 0; a < n.attributes.length; a++) {
      var at = n.attributes[a];
      var name = at.name;
      var lname = name.toLowerCase();
      if (lname.indexOf('hint-') === 0) continue;
      var whole = at.value.match(WHOLE);
      if (EVENTS[lname]) {
        if (whole) {
          var fn = lookup(whole[1], scope);
          if (typeof fn === 'function') el.__dc[lname] = fn;
        }
        continue;
      }
      if (whole) {
        var v = lookup(whole[1], scope);
        if (v === undefined || v === null || v === false) {
          if (BOOL_PROPS[lname] || !(lname.indexOf('aria-') === 0 || lname.indexOf('data-') === 0)) continue;
          if (v === false) el.setAttribute(name, 'false');
          continue;
        }
        if (v === true) { el.setAttribute(name, BOOL_PROPS[lname] ? '' : (lname.indexOf('aria-') === 0 || lname.indexOf('data-') === 0 ? 'true' : '')); continue; }
        el.setAttribute(name, String(v));
      } else {
        el.setAttribute(name, at.value.indexOf('{{') === -1 ? at.value : interp(at.value, scope));
      }
    }
    var kids = n.localName === 'template' ? n.content.childNodes : n.childNodes;
    var rendered = renderList(kids, scope, []);
    for (var k = 0; k < rendered.length; k++) el.appendChild(rendered[k]);
    out.push(el);
  }

  // ---- patch the live DOM to match fresh nodes, keeping focus and input state ----
  function same(a, b) {
    if (a.nodeType !== b.nodeType) return false;
    if (a.nodeType !== 1) return true;
    return a.namespaceURI === b.namespaceURI && a.nodeName === b.nodeName &&
      (a.localName !== 'input' || a.getAttribute('type') === b.getAttribute('type'));
  }
  function syncProps(el) {
    var t = el.localName;
    if (t === 'input' || t === 'textarea' || t === 'select') {
      if (el.type === 'checkbox' || el.type === 'radio') {
        var c = el.hasAttribute('checked');
        if (el.checked !== c) el.checked = c;
      } else if (el.hasAttribute('value')) {
        var v = el.getAttribute('value');
        if (el.value !== v) el.value = v;
      }
    }
  }
  function patchAttrs(oldEl, newEl) {
    var i;
    for (i = oldEl.attributes.length - 1; i >= 0; i--) {
      var n = oldEl.attributes[i].name;
      if (!newEl.hasAttribute(n)) oldEl.removeAttribute(n);
    }
    for (i = 0; i < newEl.attributes.length; i++) {
      var at = newEl.attributes[i];
      if (oldEl.getAttribute(at.name) !== at.value) oldEl.setAttribute(at.name, at.value);
    }
    oldEl.__dc = newEl.__dc;
  }
  function morph(parent, fresh) {
    var i;
    for (i = 0; i < fresh.length; i++) {
      var old = parent.childNodes[i];
      var nw = fresh[i];
      if (!old) { parent.appendChild(nw); syncTree(nw); continue; }
      if (!same(old, nw)) { parent.replaceChild(nw, old); syncTree(nw); continue; }
      if (old.nodeType === 3) { if (old.data !== nw.data) old.data = nw.data; continue; }
      if (old.nodeType === 1) {
        patchAttrs(old, nw);
        morph(old, Array.prototype.slice.call(nw.childNodes));
        syncProps(old);
      }
    }
    while (parent.childNodes.length > fresh.length) parent.removeChild(parent.lastChild);
  }
  function syncTree(node) {
    if (node.nodeType !== 1) return;
    syncProps(node);
    for (var i = 0; i < node.childNodes.length; i++) syncTree(node.childNodes[i]);
  }

  // ---- events: delegated, bubbling like React ----
  function textLike(el) {
    var t = el.localName;
    if (t === 'textarea') return true;
    if (t !== 'input') return false;
    return el.type !== 'checkbox' && el.type !== 'radio';
  }
  function dispatch(e) {
    var map = { click: ['onclick'], keydown: ['onkeydown'], submit: ['onsubmit'], input: ['oninput'], change: [] };
    if (e.type === 'input' && textLike(e.target)) map.input.push('onchange');
    if (e.type === 'change' && !textLike(e.target)) map.change.push('onchange');
    var keys = map[e.type] || [];
    var stopped = false;
    var orig = e.stopPropagation;
    e.stopPropagation = function () { stopped = true; orig.call(e); };
    for (var el = e.target; el && el !== mounted.root.parentNode; el = el.parentNode) {
      if (!el.__dc) continue;
      for (var k = 0; k < keys.length; k++) {
        var fn = el.__dc[keys[k]];
        if (fn) { try { fn(e); } catch (err) { console.error(err); } }
      }
      if (stopped) break;
    }
  }

  // Maps: below their design width, scale the whole map down as one picture,
  // so labels keep their places instead of crowding together on phones.
  var fitStyle = null;
  function fitMaps() {
    var figs = document.querySelectorAll('figure[data-map]');
    if (!figs.length) return;
    if (!fitStyle) { fitStyle = document.createElement('style'); document.head.appendChild(fitStyle); }
    var css = '';
    for (var i = 0; i < figs.length; i++) {
      var f = figs[i];
      var w = f.clientWidth, h = f.clientHeight;
      var W = Number(f.getAttribute('data-map-w')) || 600;
      if (!w || w >= W) continue;
      var s = w / W;
      css += 'figure[data-map="' + f.getAttribute('data-map') + '"]>.pc-stage{inset:auto!important;left:0;top:0;' +
        'width:' + W + 'px;height:' + (h / s).toFixed(1) + 'px;transform:scale(' + s.toFixed(4) + ');transform-origin:0 0}';
    }
    if (fitStyle.textContent !== css) fitStyle.textContent = css;
  }
  var fitTimer = null;
  window.addEventListener('resize', function () { clearTimeout(fitTimer); fitTimer = setTimeout(fitMaps, 100); });

  function draw() {
    var inst = mounted.inst;
    var vals = inst.renderVals() || {};
    var fresh = renderList(mounted.tpl.content.childNodes, vals, []);
    morph(mounted.root, fresh);
    fitMaps();
  }

  window.DC = {
    mount: function (Component, props) {
      var tpl = document.getElementById('dc-tpl');
      var root = document.getElementById('dc-root');
      var inst = new Component(props || {});
      if (!inst.state) inst.state = {};
      mounted = { inst: inst, tpl: tpl, root: root };
      ['click', 'input', 'change', 'keydown', 'submit'].forEach(function (t) { root.addEventListener(t, dispatch); });
      draw();
      if (typeof inst.componentDidMount === 'function') inst.componentDidMount();
      window.addEventListener('pagehide', function () {
        if (typeof inst.componentWillUnmount === 'function') inst.componentWillUnmount();
      });
    }
  };
})();
