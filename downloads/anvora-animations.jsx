/*  Anvora Animations — a ScriptUI panel for EffectCraft and Adobe After Effects
    -----------------------------------------------------------------------------
    Builds all nine Anvora animations as real, editable compositions:
      01 Flowing ribbons            06 SaaS gradient transition
      02 Cinematic chromatic bg     07 SaaS pixel transition
      03 Kinetic text               08 Photo carousel
      04 Text carousel              09 Phone showcase
      05 Roadmap
    Pick an animation, set the options, press "Create composition". Each comp gets a
    "Controls" layer with sliders/colour controls (Effect Controls panel) for precise,
    live tweaking afterwards; everything else is plain layers, keyframes and expressions.

    Install: copy this file into the "ScriptUI Panels" folder and restart, then open it
    from the Window menu. (It also runs as a normal script: File ▸ Scripts ▸ Run Script File.)
    Written for the documented After Effects scripting API (ExtendScript / ES3 syntax).
    Version 1.0 · Anvora                                                            */

(function anvoraAnimations(thisObj) {

    var VERSION = "1.0";
    var MISSING = [];   // effects or parameters the host could not provide

    // =============================================================== small helpers
    function trim(s) { return String(s).replace(/^\s+|\s+$/g, ""); }
    function lines(s) {
        var a = String(s).split(/\r\n|\r|\n/), out = [];
        for (var i = 0; i < a.length; i++) { var t = trim(a[i]); if (t.length) out.push(t); }
        return out;
    }
    function clamp(x, a, b) { return Math.max(a, Math.min(b, x)); }
    function num(v, d) { var n = parseFloat(v); return isNaN(n) ? d : n; }
    function hex(h) {
        h = trim(h).replace("#", "");
        if (h.length === 3) h = h.charAt(0) + h.charAt(0) + h.charAt(1) + h.charAt(1) + h.charAt(2) + h.charAt(2);
        var n = parseInt(h, 16); if (isNaN(n)) n = 0;
        return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
    }
    function mixc(a, b, k) { return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k]; }
    var WHITE = [1, 1, 1], BLACK = [0.03, 0.05, 0.04];
    function paletteAt(pal, f) {          // pal: array of [r,g,b]; f in 0..1
        if (pal.length === 1) return pal[0];
        var x = clamp(f, 0, 1) * (pal.length - 1), i = Math.min(pal.length - 2, Math.floor(x));
        return mixc(pal[i], pal[i + 1], x - i);
    }
    function hexes(list) { var o = []; for (var i = 0; i < list.length; i++) o.push(hex(list[i])); return o; }
    function sizeOf(label) {
        if (label.indexOf("16:9") === 0) return [1920, 1080];
        if (label.indexOf("1:1") === 0) return [1080, 1080];
        if (label.indexOf("4:5") === 0) return [1080, 1350];
        return [1080, 1920];
    }
    function uname(base) {        // "01 Flowing ribbons", then "… 2", "… 3" if that name is taken
        var taken = {}, n = 1;
        try { for (var i = 1; i <= app.project.numItems; i++) taken[app.project.item(i).name] = true; } catch (e) {}
        while (taken[n === 1 ? base : base + " " + n]) n++;
        return n === 1 ? base : base + " " + n;
    }
    function js(s) { return "'" + String(s).replace(/\\/g, "\\\\").replace(/'/g, "\\'") + "'"; }  // string literal for expressions
    function arr(a) { return "[" + a.join(",") + "]"; }
    function r3(x) { return Math.round(x * 1000) / 1000; }

    // =============================================================== comp / layer helpers
    function newComp(name, w, h, dur, fps) {
        return app.project.items.addComp(name, w, h, 1, Math.max(0.5, dur), fps);
    }
    function tr(l, m) { return l.property("ADBE Transform Group").property(m); }
    function setPos(l, p) { tr(l, "ADBE Position").setValue(p); }
    function solid(comp, col, name, w, h) {
        return comp.layers.addSolid(col, name, w || comp.width, h || comp.height, 1);
    }
    function nullLayer(comp, name) {
        var l = comp.layers.addNull(); l.name = name;
        try { tr(l, "ADBE Anchor Point").setValue([0, 0]); } catch (e) {}
        return l;
    }
    function fx(l, match, params) {
        var e;
        try { e = l.property("ADBE Effect Parade").addProperty(match); }
        catch (err) { note("effect " + match); return null; }
        if (!e) { note("effect " + match); return null; }
        if (params) for (var k in params) if (params.hasOwnProperty(k)) setp(e, k, params[k]);
        return e;
    }
    function note(what) { for (var i = 0; i < MISSING.length; i++) if (MISSING[i] === what) return; MISSING.push(what); }
    // set an effect parameter by one of several names ("Glow Radius|Radius") or a 1-based index ("#3")
    function findp(e, name) {
        var names = String(name).split("|");
        for (var i = 0; i < names.length; i++) {
            var p = null;
            try {
                var path = names[i].split(">"); p = e;
                for (var j = 0; j < path.length && p; j++) p = path[j].charAt(0) === "#" ? p.property(parseInt(path[j].substr(1), 10)) : p.property(path[j]);
            } catch (err) { p = null; }
            if (p) return p;
        }
        return null;
    }
    function setp(e, name, v) {
        if (!e) return null;
        var p = findp(e, name);
        if (!p) { note(e.name + " ▸ " + name); return null; }
        try {
            if (typeof v === "number" && /Opacity/.test(name)) { try { if (p.hasMax && p.maxValue > 100) v = v * p.maxValue / 100; } catch (e0) {} }
            p.setValue(v);
        } catch (err) { note(e.name + " ▸ " + name); }
        return p;
    }
    function setpExpr(e, name, expr) { var p = findp(e, name); if (!p) { note(e.name + " ▸ " + name); return; } try { p.expression = expr; } catch (err) { note("expression on " + e.name + " ▸ " + name); } }
    function ctl(l, kind, name, v) {
        var m = { slider: "ADBE Slider Control", color: "ADBE Color Control", check: "ADBE Checkbox Control", point: "ADBE Point Control", angle: "ADBE Angle Control" }[kind];
        var e = l.property("ADBE Effect Parade").addProperty(m);
        e.name = name; try { e.property(1).setValue(v); } catch (err) {}
        return e;
    }
    function parentTo(l, p) { try { l.setParentWithJump(p); } catch (e) { l.parent = p; } return l; }
    function expr(prop, s) { try { prop.expression = s; } catch (e) { note("expression on " + prop.name); } }

    // keyframes: keys = [[time, value], ...]; ease: "smooth" | "linear" | "out" | "in" | [outInfluence, inInfluence]
    function keys(prop, ks, ease) {
        for (var i = 0; i < ks.length; i++) prop.setValueAtTime(ks[i][0], ks[i][1]);
        if (ease === "linear") return prop;
        var infl = ease === "out" ? [8, 80] : ease === "in" ? [80, 8] : (ease instanceof Array ? ease : [66, 66]);
        var n = prop.numKeys;
        for (var k = 1; k <= n; k++) {
            var done = false, dims = [1, 2, 3];
            for (var d = 0; d < dims.length && !done; d++) {
                try {
                    var ein = [], eout = [];
                    for (var j = 0; j < dims[d]; j++) { ein.push(new KeyframeEase(0, infl[1])); eout.push(new KeyframeEase(0, infl[0])); }
                    prop.setTemporalEaseAtKey(k, ein, eout); done = true;
                } catch (err) {}
            }
        }
        return prop;
    }
    function text(comp, str, o) {
        var l = comp.layers.addText(str);
        var sp = l.property("ADBE Text Properties").property("ADBE Text Document");
        var td = sp.value;
        try { td.resetCharStyle(); } catch (e0) {}
        td.fontSize = o.size || 60;
        td.applyFill = true; td.fillColor = o.color || [1, 1, 1];
        td.applyStroke = false;
        if (o.font) { try { td.font = o.font; } catch (e1) { note("font " + o.font); } }
        if (o.tracking != null) { try { td.tracking = o.tracking; } catch (e2) {} }
        try {
            td.justification = o.justify === "left" ? ParagraphJustification.LEFT_JUSTIFY
                : o.justify === "right" ? ParagraphJustification.RIGHT_JUSTIFY : ParagraphJustification.CENTER_JUSTIFY;
        } catch (e3) {}
        sp.setValue(td);
        // anchor on the visual middle of the line so scaling and placing feel natural
        try { tr(l, "ADBE Anchor Point").setValue([0, -(o.size || 60) * 0.35]); } catch (e4) {}
        if (o.pos) setPos(l, o.pos);
        if (o.name) l.name = o.name;
        return l;
    }
    function textWidth(l, fallbackChars, size) {
        try { var r = l.sourceRectAtTime(0, false); if (r && r.width > 0) return r.width; } catch (e) {}
        return fallbackChars * size * 0.52;
    }
    // vector paths
    function shapePath(verts, closed, smooth) {
        var s = new Shape(), ins = [], outs = [], n = verts.length;
        for (var i = 0; i < n; i++) {
            if (!smooth) { ins.push([0, 0]); outs.push([0, 0]); continue; }
            var a = verts[Math.max(0, i - 1)], b = verts[Math.min(n - 1, i + 1)];
            var t = [(b[0] - a[0]) / 6, (b[1] - a[1]) / 6];
            ins.push([-t[0], -t[1]]); outs.push(t);
        }
        s.vertices = verts; s.inTangents = ins; s.outTangents = outs; s.closed = !!closed;
        return s;
    }
    function rrPath(cx, cy, w, h, r) {        // rounded rectangle as a Shape
        r = Math.max(0, Math.min(r, w / 2, h / 2));
        var k = 0.5523 * r, l = cx - w / 2, t = cy - h / 2, rt = cx + w / 2, b = cy + h / 2, s = new Shape();
        s.vertices = [[l + r, t], [rt - r, t], [rt, t + r], [rt, b - r], [rt - r, b], [l + r, b], [l, b - r], [l, t + r]];
        s.inTangents = [[-k, 0], [0, 0], [0, -k], [0, 0], [k, 0], [0, 0], [0, k], [0, 0]];
        s.outTangents = [[0, 0], [k, 0], [0, 0], [0, k], [0, 0], [-k, 0], [0, 0], [0, -k]];
        s.closed = true; return s;
    }
    function ellipsePath(cx, cy, rx, ry) {
        var kx = 0.5523 * rx, ky = 0.5523 * ry, s = new Shape();
        s.vertices = [[cx, cy - ry], [cx + rx, cy], [cx, cy + ry], [cx - rx, cy]];
        s.inTangents = [[-kx, 0], [0, -ky], [kx, 0], [0, ky]];
        s.outTangents = [[kx, 0], [0, ky], [-kx, 0], [0, -ky]];
        s.closed = true; return s;
    }
    // shape layers
    function shapeLayer(comp, name) { var l = comp.layers.addShape(); l.name = name; return l; }
    function group(l, name) {
        var g = l.property("ADBE Root Vectors Group").addProperty("ADBE Vector Group"); if (name) g.name = name; return g;
    }
    function vecs(g) { return g.property("ADBE Vectors Group"); }
    function addRect(g, w, h, round, pos) {
        var r = vecs(g).addProperty("ADBE Vector Shape - Rect");
        r.property("ADBE Vector Rect Size").setValue([w, h]);
        r.property("ADBE Vector Rect Roundness").setValue(round || 0);
        if (pos) r.property("ADBE Vector Rect Position").setValue(pos);
        return r;
    }
    function addEllipse(g, w, h, pos) {
        var e = vecs(g).addProperty("ADBE Vector Shape - Ellipse");
        e.property("ADBE Vector Ellipse Size").setValue([w, h]);
        if (pos) e.property("ADBE Vector Ellipse Position").setValue(pos);
        return e;
    }
    function addPath(g, shape) {
        var p = vecs(g).addProperty("ADBE Vector Shape - Group");
        p.property("ADBE Vector Shape").setValue(shape);
        return p;
    }
    function addFill(g, col, opacity) {
        var f = vecs(g).addProperty("ADBE Vector Graphic - Fill");
        f.property("ADBE Vector Fill Color").setValue(col);
        if (opacity != null) f.property("ADBE Vector Fill Opacity").setValue(opacity);
        return f;
    }
    function addStroke(g, col, width, round) {
        var s = vecs(g).addProperty("ADBE Vector Graphic - Stroke");
        s.property("ADBE Vector Stroke Color").setValue(col);
        s.property("ADBE Vector Stroke Width").setValue(width);
        if (round) { try { s.property("ADBE Vector Stroke Line Cap").setValue(2); s.property("ADBE Vector Stroke Line Join").setValue(2); } catch (e) {} }
        return s;
    }
    function addTrim(g) { return vecs(g).addProperty("ADBE Vector Filter - Trim"); }
    function mask(l, shape, mode, feather) {
        var m = l.property("ADBE Mask Parade").addProperty("ADBE Mask Atom");
        m.property("ADBE Mask Shape").setValue(shape);
        if (mode) { try { m.maskMode = mode; } catch (e) {} }
        if (feather) m.property("ADBE Mask Feather").setValue([feather, feather]);
        return m;
    }
    // footage: import a file, or return null
    function importFile(path) {
        if (!path) return null;
        try {
            var f = new File(path); if (!f.exists) return null;
            return app.project.importFile(new ImportOptions(f));
        } catch (e) { note("could not import " + path); return null; }
    }
    function coverScale(item, w, h) {
        var k = Math.max(w / item.width, h / item.height) * 100; return [k, k];
    }
    // a colourful placeholder "photo" for when no file is chosen
    function placeholder(comp, w, h, c1, c2, name) {
        var l = solid(comp, hex(c1), name || "Placeholder", w, h);
        fx(l, "ADBE Ramp", { "Start of Ramp": [0, 0], "Start Color": hex(c1), "End of Ramp": [w, h], "End Color": hex(c2) });
        return l;
    }

    // =============================================================== 01 Flowing ribbons
    var RIBBON_PALETTES = {
        "Original": ["#FF5E7E", "#FF9A5A", "#FFD166", "#62E3A6", "#4CC2FF", "#8B6CFF"],
        "Anvora brand": ["#6840FF", "#9B7BFF", "#C9B8FF", "#A1FF62"],
        "Ocean": ["#0B3D91", "#1E88E5", "#26C6DA", "#B2EBF2"],
        "Night": ["#2A1F5C", "#4A36A8", "#6840FF", "#A1FF62"]
    };
    function buildRibbons(o) {
        var W = o.size[0], H = o.size[1], comp = newComp(uname("01 Flowing ribbons"), W, H, o.dur, o.fps);
        if (!o.transparent) solid(comp, hex("#151313"), "Background");
        var ctrl = nullLayer(comp, "Ribbon Controls");
        ctl(ctrl, "slider", "Drift (px)", r3(Math.min(W, H) * 0.025));
        ctl(ctrl, "slider", "Drift speed", 0.6);
        var pal = hexes(RIBBON_PALETTES[o.palette] || RIBBON_PALETTES.Original);
        var N = Math.max(2, Math.round(o.bands)), P = Math.max(1, o.period), spread = H * 0.045 * 16 / N;
        var width = H / N * 0.9 * o.thick / 100 * 16 / Math.max(N, 1) * (N / 16);
        width = Math.max(2, H * 0.06 * o.thick / 100 * 16 / N);
        for (var i = 0; i < N; i++) {
            var off = i - (N - 1) / 2, col = paletteAt(pal, i / (N - 1));
            var bowed = [], pinched = [];
            for (var k = 0; k <= 10; k++) {
                var u = k / 10, x = -0.1 * W + u * 1.2 * W;
                bowed.push([x, H / 2 + off * spread * (1 + 0.6 * Math.sin(Math.PI * u)) + H * 0.12 * Math.sin(2 * Math.PI * u + 0.3 + i * 0.05)]);
                pinched.push([x, H / 2 + off * spread * (0.12 + 0.88 * Math.abs(2 * u - 1)) + H * 0.08 * Math.sin(2 * Math.PI * u + 1.2 + i * 0.05)]);
            }
            var l = shapeLayer(comp, "Ribbon " + (i + 1)), g = group(l, "Ribbon");
            var path = addPath(g, shapePath(pinched, false, true)).property("ADBE Vector Shape");
            keys(path, [[0, shapePath(pinched, false, true)], [P / 2, shapePath(bowed, false, true)], [P, shapePath(pinched, false, true)]], "smooth");
            expr(path, "loopOut('cycle')");
            addStroke(g, col, width, true);
            tr(l, "ADBE Opacity").setValue(88);
            try { tr(l, "ADBE Anchor Point").setValue([0, 0]); setPos(l, [0, 0]); } catch (e) {}
            expr(tr(l, "ADBE Position"), "var c=thisComp.layer('Ribbon Controls');[value[0]+Math.sin(time*c.effect('Drift speed')(1)+" + r3(i * 0.4) + ")*c.effect('Drift (px)')(1), value[1]]");
        }
        if (o.glow) {
            var adj = solid(comp, [1, 1, 1], "Glow"); adj.adjustmentLayer = true;
            fx(adj, "ADBE Glo2", { "Glow Threshold": 55, "Glow Radius": r3(H * 0.04), "Glow Intensity": 0.6 });
        }
        ctrl.moveToBeginning();
        return comp;
    }

    // =============================================================== 02 Cinematic chromatic background
    var CHROMA_LOOKS = {
        "Chrome": null,
        "Holographic": ["#120a1e", "#d8f6ff"],
        "Gold": ["#120c04", "#ffe2a8"],
        "Ice": ["#03070d", "#bfe0ff"],
        "Anvora": ["#0a0620", "#c9ffb0"],
        "Ember": ["#120402", "#ffb27a"]
    };
    function buildChroma(o) {
        var W = o.size[0], H = o.size[1], mainName = uname("02 Chromatic background");
        // the silky source: fractal noise twisted by turbulent displace
        var src = newComp(mainName + " · source", W, H, o.dur, o.fps);
        var n = solid(src, [0, 0, 0], "Silk");
        var noise = fx(n, "ADBE Fractal Noise", { "Contrast": 230, "Brightness": -48, "Complexity": 3.2, "Transform>Scale|Scale": 260 });
        if (noise) setpExpr(noise, "Evolution", "time*" + r3(60 * o.speed));
        var td = fx(n, "ADBE Turbulent Displace", { "Amount": 90, "Size": r3(Math.min(W, H) * 0.25) });
        if (td) setpExpr(td, "Evolution", "time*" + r3(40 * o.speed));
        fx(n, "ADBE Box Blur2", { "Blur Radius": r3(Math.min(W, H) * 0.008), "Iterations": 2 });
        var comp = newComp(mainName, W, H, o.dur, o.fps);
        if (!o.transparent) solid(comp, [0, 0, 0], "Background");
        var ctrl = nullLayer(comp, "Chroma Controls");
        ctl(ctrl, "slider", "Chromatic split (%)", o.split);
        // three copies, each keeping one colour channel and scaled a little differently: light splits like a lens
        var chans = [[1, 0, 0], [0, 1, 0], [0, 0, 1]];
        for (var c = 0; c < 3; c++) {
            var cl = comp.layers.add(src); cl.name = ["Red", "Green", "Blue"][c] + " light";
            fx(cl, "ADBE Tint", { "Map Black To": [0, 0, 0], "Map White To": chans[c], "Amount to Tint": 100 });
            try { cl.blendingMode = BlendingMode.ADD; } catch (e) {}
            expr(tr(cl, "ADBE Scale"), "var s=thisComp.layer('Chroma Controls').effect('Chromatic split (%)')(1);var k=100+s*" + (c - 1) + ";[k,k]");
        }
        var look = CHROMA_LOOKS[o.look];
        if (look) {
            var lk = solid(comp, [1, 1, 1], "Look"); lk.adjustmentLayer = true;
            fx(lk, "ADBE Tint", { "Map Black To": hex(look[0]), "Map White To": hex(look[1]), "Amount to Tint": 55 });
        }
        var gl = solid(comp, [1, 1, 1], "Glow"); gl.adjustmentLayer = true;
        fx(gl, "ADBE Glo2", { "Glow Threshold": 60, "Glow Radius": r3(Math.min(W, H) * 0.05), "Glow Intensity": 0.5 });
        if (o.grain > 0) { var gr = solid(comp, [1, 1, 1], "Grain"); gr.adjustmentLayer = true; fx(gr, "ADBE Noise", { "Amount of Noise": o.grain / 10 }); }
        if (!o.transparent) {
            var vg = solid(comp, [0, 0, 0], "Vignette");
            mask(vg, ellipsePath(W / 2, H / 2, W * 0.62, H * 0.62), MaskMode.SUBTRACT, Math.min(W, H) * 0.35);
            tr(vg, "ADBE Opacity").setValue(55);
        }
        if (o.showText) {
            var base = Math.min(W, H * 1.78), big = base * 0.085;
            var t1 = text(comp, o.title, { size: big, font: o.font, color: [1, 1, 1], pos: [W / 2, H / 2], name: "Title" });
            var t2 = text(comp, o.sub, { size: big * 0.36, font: o.font, color: [1, 1, 1], pos: [W / 2, H / 2 + big * 0.75], name: "Subtitle" });
            var ds = fx(t1, "ADBE Drop Shadow", { "Shadow Color": [1, 0.15, 0.25], "Opacity": 60, "Direction": 270, "Distance": r3(big * 0.03), "Softness": 0 });
        }
        ctrl.moveToBeginning();
        return comp;
    }

    // =============================================================== 03 Kinetic text
    var KT_PAL = { "Sunset": ["#FF7A59", "#FF4D8D", "#8C5CFF"], "Anvora": ["#6840FF", "#8F6BFF", "#59C98A"], "Mono": ["#151313", "#555555", "#999999"] };
    function buildKinetic(o) {
        var W = o.size[0], H = o.size[1];
        var scenes = [], ls = lines(o.scenes);
        for (var i = 0; i < ls.length; i++) {
            var parts = ls[i].split("|");
            scenes.push({ text: trim(parts[0]), style: trim(parts[1] || "blur").toLowerCase(), size: trim(parts[2] || "medium").toLowerCase() });
        }
        if (!scenes.length) scenes.push({ text: "Your text here", style: "blur", size: "big" });
        var sp = Math.max(0.2, o.speed), t = 0.3, tl = [];
        for (var s = 0; s < scenes.length; s++) {
            var words = scenes[s].text.split(/\s+/).length;
            var enter = 0.55 / sp, hold = (0.55 + words * 0.16) / sp, exit = 0.45 / sp;
            if (scenes[s].style === "type") enter = Math.max(enter, scenes[s].text.length / (18 * sp));
            tl.push({ start: t, enter: enter, hold: hold, exit: exit });
            t += enter + hold + exit * 0.45;
        }
        var total = t + 0.6;
        var comp = newComp(uname("03 Kinetic text"), W, H, total, o.fps);
        var dark = o.bg === "Dark", ink = dark ? [1, 1, 1] : hex("#151313");
        if (o.bg === "Soft pastel") { var b = solid(comp, hex("#FBEDE6"), "Background"); fx(b, "ADBE Ramp", { "Start of Ramp": [0, 0], "Start Color": hex("#FDEBE3"), "End of Ramp": [W, H], "End Color": hex("#E7E5FB") }); }
        else if (o.bg === "White") solid(comp, [1, 1, 1], "Background");
        else if (dark) solid(comp, hex("#151313"), "Background");
        var pal = hexes(KT_PAL[o.palette] || KT_PAL.Sunset), ref = Math.min(H, W * 9 / 16);
        for (var j = 0; j < scenes.length; j++) {
            var sc = scenes[j], T = tl[j], hasStar = sc.text.indexOf("*") >= 0, str = sc.text.replace(/\*/g, "").replace(/\s*\/\s*/g, "\r");
            var size = ref * o.textSize / 100 * ({ big: 0.26, medium: 0.12, small: 0.072 }[sc.size] || 0.12);
            var l = text(comp, str, { size: size, font: o.font, color: hasStar ? pal[j % pal.length] : ink, pos: [W / 2, H / 2], name: (j + 1) + " · " + sc.style });
            l.inPoint = T.start; l.outPoint = Math.min(total, T.start + T.enter + T.hold + T.exit);
            var a = T.start, b2 = a + T.enter, c = b2 + T.hold, d = c + T.exit, op = tr(l, "ADBE Opacity"), pos = tr(l, "ADBE Position"), scl = tr(l, "ADBE Scale");
            keys(op, [[a, 0], [a + T.enter * 0.6, 100], [c, 100], [d, 0]], "smooth");
            if (sc.style === "blur" || sc.style === "smear") {
                var bl = fx(l, "ADBE Gaussian Blur 2", {});
                if (bl) { var bp = findp(bl, "Blurriness"); if (bp) keys(bp, [[a, size * 0.5], [b2, 0], [c, 0], [d, size * 0.4]], "out"); }
                keys(scl, [[a, [128, 128]], [b2, [100, 100]], [c, [100, 100]], [d, [92, 92]]], "out");
            } else if (sc.style === "rise") {
                keys(pos, [[a, [W / 2, H / 2 + size * 0.8]], [b2, [W / 2, H / 2]], [c, [W / 2, H / 2]], [d, [W / 2, H / 2 - size * 0.5]]], "out");
            } else if (sc.style === "slide") {
                keys(pos, [[a, [W / 2 - W * 0.18, H / 2]], [b2, [W / 2, H / 2]], [c, [W / 2, H / 2]], [d, [W / 2 + W * 0.12, H / 2]]], "out");
            } else if (sc.style === "pop") {
                keys(scl, [[a, [40, 40]], [a + T.enter * 0.7, [108, 108]], [b2, [100, 100]], [c, [100, 100]], [d, [70, 70]]], "smooth");
            } else if (sc.style === "type") {
                expr(l.property("ADBE Text Properties").property("ADBE Text Document"),
                    "var n=Math.floor((time-inPoint)*" + r3(sc.text.length / Math.max(0.1, T.enter)) + ");n>=value.length?value:value.substr(0,Math.max(0,n))+'|'");
            }
        }
        return comp;
    }

    // =============================================================== 04 Text carousel
    function buildTextCarousel(o) {
        var W = o.size[0], H = o.size[1], words = lines(o.words);
        if (!words.length) words = ["Your words here"];
        var n = words.length, total = n * (o.hold + o.move);
        var comp = newComp(uname("04 Text carousel"), W, H, total, o.fps);
        var mode = { "Circle (opens right)": "R", "Circle (opens left)": "L", "Straight line (vertical)": "V", "Straight line (horizontal)": "X" }[o.layout] || "R";
        if (o.bg !== "Transparent") {
            var bgc = o.bg === "White" ? [1, 1, 1] : o.bg === "Dark" ? hex("#141313") : hex("#EFEFEF");
            var bg = solid(comp, bgc, "Background");
            if (o.bg === "Light grey grid") fx(bg, "ADBE Grid", { "Anchor": [W * 0.4, H / 2], "Size From": 3, "Width": r3(H * 0.166), "Height": r3(H * 0.166), "Border": r3(Math.max(1, H * 0.0035)), "Color": [1, 1, 1] });
        }
        var fs = H * o.fontSize / 100;
        var ctrl = nullLayer(comp, "Carousel Controls");
        ctl(ctrl, "slider", "Radius (px)", r3(H * o.radius / 100));
        ctl(ctrl, "slider", "Angle between words", o.spacing);
        ctl(ctrl, "slider", "Line spacing (px)", r3(mode === "X" ? fs * 4.2 : fs * 1.5));
        ctl(ctrl, "slider", "Pointer X", r3(W * (mode === "L" ? 0.62 : mode === "X" ? 0.5 : 0.4)));
        ctl(ctrl, "slider", "Pointer Y", r3(H / 2));
        ctl(ctrl, "slider", "Gap from pointer (px)", r3(fs * 0.7));
        ctl(ctrl, "slider", "Active moves out (px)", r3(mode === "X" ? 0 : fs * 1.5));
        ctl(ctrl, "slider", "Active size (%)", 112);
        ctl(ctrl, "slider", "Hold (s)", o.hold);
        ctl(ctrl, "slider", "Move (s)", o.move);
        ctl(ctrl, "slider", "Visible range", mode === "R" || mode === "L" ? 95 : 4);
        ctl(ctrl, "slider", "Fade (%)", 65);
        ctl(ctrl, "slider", "Other words opacity (%)", 100);
        ctl(ctrl, "check", "Words follow the curve", 1);
        ctl(ctrl, "color", "Active colour", hex(o.active));
        ctl(ctrl, "color", "Other colour", hex(o.inactive));
        var C = "var c=thisComp.layer('Carousel Controls');function g(n){return c.effect(n)(1);}";
        for (var i = 0; i < n; i++) {
            var just = mode === "L" ? "right" : mode === "X" ? "center" : "left";
            var l = text(comp, words[i], { size: fs, font: o.font, color: [1, 1, 1], justify: just, name: "Word " + (i + 1) });
            var pre = C + "var n=" + n + ",i=" + i + ";var hold=g('Hold (s)'),mv=Math.max(0.01,g('Move (s)'));var s=hold+mv;var k=Math.floor(time/s);var f=time-k*s;" +
                "var u=Math.min(1,Math.max(0,(f-hold)/mv));var e=u<0.5?4*u*u*u:1-Math.pow(-2*u+2,3)/2;var p=((k+e)%n+n)%n;var d=i-p;d=((d%n)+n)%n;if(d>n/2)d-=n;var a=1-Math.min(1,Math.abs(d));";
            var posE;
            if (mode === "R" || mode === "L") {
                var sg = mode === "L" ? -1 : 1;
                posE = pre + "var R=g('Radius (px)'),ang=d*g('Angle between words')*Math.PI/180,r=R+g('Gap from pointer (px)')+g('Active moves out (px)')*a;[g('Pointer X')-(" + sg + ")*R+(" + sg + ")*Math.cos(ang)*r, g('Pointer Y')+Math.sin(ang)*r]";
                expr(tr(l, "ADBE Rotate Z"), pre + "g('Words follow the curve')==1?(" + sg + ")*d*g('Angle between words'):0");
            } else if (mode === "V") {
                posE = pre + "[g('Pointer X')+g('Gap from pointer (px)')+g('Active moves out (px)')*a, g('Pointer Y')+d*g('Line spacing (px)')]";
            } else {
                posE = pre + "[g('Pointer X')+d*g('Line spacing (px)'), g('Pointer Y')+g('Gap from pointer (px)')]";
            }
            expr(tr(l, "ADBE Position"), posE);
            expr(tr(l, "ADBE Scale"), pre + "var z=100*(1+(g('Active size (%)')/100-1)*a);[z,z]");
            var rng = mode === "R" || mode === "L" ? "g('Visible range')/Math.max(0.5,g('Angle between words'))" : "g('Visible range')";
            expr(tr(l, "ADBE Opacity"), pre + "var rg=" + rng + ",fd=g('Fade (%)')/100,x=Math.abs(d),io=g('Other words opacity (%)');var q=x<=rg*(1-fd)?1:Math.max(0,1-(x-rg*(1-fd))/Math.max(0.001,rg*fd));q*(io+(100-io)*a)");
            var fill = fx(l, "ADBE Fill", {});
            if (fill) setpExpr(fill, "Color", pre + "var A=g('Active colour'),B=g('Other colour');[B[0]+(A[0]-B[0])*a,B[1]+(A[1]-B[1])*a,B[2]+(A[2]-B[2])*a,1]");
        }
        if (o.pointer) {
            var pl = shapeLayer(comp, "Pointer"), pg = group(pl, "Triangle"), ps = fs * 0.62;
            var tri = mode === "X" ? [[-ps * 0.6, -ps], [ps * 0.6, -ps], [0, 0]] : mode === "L" ? [[ps * 0.85, -ps * 0.55], [0, 0], [ps * 0.85, ps * 0.55]] : [[-ps * 0.85, -ps * 0.55], [0, 0], [-ps * 0.85, ps * 0.55]];
            addPath(pg, shapePath(tri, true, false));
            var pf = addFill(pg, hex(o.active));
            expr(pf.property("ADBE Vector Fill Color"), "thisComp.layer('Carousel Controls').effect('Active colour')(1)");
            expr(tr(pl, "ADBE Position"), "var c=thisComp.layer('Carousel Controls');[c.effect('Pointer X')(1), c.effect('Pointer Y')(1)" + (mode === "X" ? "-" + r3(fs * 0.9) : "") + "]");
        }
        ctrl.moveToBeginning();
        return comp;
    }

    // =============================================================== 05 Roadmap
    function buildRoadmap(o) {
        var W = o.size[0], H = o.size[1], steps = lines(o.steps);
        if (!steps.length) steps = ["your first step"];
        var A = hex(o.accent), ph = Math.min(W, H) * o.pillH / 100, fs = ph * 0.4, pad = ph * 0.45, iconW = ph * 0.62;
        var dir = { "Stairs down to the right": "right", "Stairs down to the left": "left", "Straight down": "down", "In a row": "row" }[o.layout] || "right";
        var sgn = dir === "left" ? -1 : 1, dx = ph * o.stepX / 100, dy = ph * o.stepY / 100;
        // timing (matches the website)
        var delay = 0.3, pillT = 0.7, connT = 0.5, gapT = 0.35, holdEnd = 1.5, t = delay, tl = [];
        for (var i = 0; i < steps.length; i++) {
            var c = i ? connT : 0, a = t + c, typeT = steps[i].length / Math.max(1, o.cps);
            tl.push({ conn: t, connEnd: t + c, pill: a, type: a + pillT * 0.55, typeEnd: a + pillT * 0.55 + typeT });
            t = a + pillT * 0.55 + typeT + gapT;
        }
        var total = tl[tl.length - 1].typeEnd + holdEnd;
        var comp = newComp(uname("05 Roadmap"), W, H, total, o.fps);
        var bgc = o.bg === "White" ? [1, 1, 1] : o.bg === "Dark" ? hex("#121614") : hex("#F4F5F3");
        if (o.bg !== "Transparent") {
            solid(comp, bgc, "Background");
            var sq = shapeLayer(comp, "Faint squares"), cs = Math.min(W, H) * 0.09;
            for (var yy = 0; yy < Math.ceil(H / cs) + 1; yy++) for (var xx = 0; xx < Math.ceil(W / cs) + 1; xx++) {
                var hh = Math.sin(xx * 12.9898 + yy * 78.233) * 43758.5453; hh -= Math.floor(hh);
                if (hh < 0.14) { var gq = group(sq, "Square"); addRect(gq, cs, cs, 0, [xx * cs + cs / 2, yy * cs + cs / 2]); addFill(gq, mixc(A, bgc, o.bg === "Dark" ? 0.88 : 0.94)); }
            }
            try { tr(sq, "ADBE Anchor Point").setValue([0, 0]); setPos(sq, [0, 0]); } catch (e) {}
        }
        // measure each step's text to size its pill
        var nodes = [];
        for (var j = 0; j < steps.length; j++) {
            var tmp = text(comp, steps[j], { size: fs, font: o.font, justify: "left" });
            var w = pad * 2 + iconW + ph * 0.12 + textWidth(tmp, steps[j].length, fs); tmp.remove();
            var nd = { text: steps[j], w: w };
            if (j === 0) { nd.ax = 0; nd.y = 0; }
            else {
                var p = nodes[j - 1];
                if (dir === "row") { nd.ax = p.ax + p.w + dx; nd.y = 0; }
                else if (dir === "down") { nd.ax = p.ax; nd.y = p.y + dy; }
                else { nd.ax = p.ax + sgn * dx; nd.y = p.y + dy; }
            }
            nd.left = sgn > 0 ? nd.ax : nd.ax - w; nd.right = nd.left + w;
            var pat = o.pattern, kind = pat === "All light" ? "light" : pat === "All dark" ? "dark" : pat === "Light and dark, alternating" ? (j % 2 ? "dark" : "light") : pat === "Light, last one dark" ? (j === steps.length - 1 ? "dark" : "light") : ["light", "dark", "neutral"][j % 3];
            nd.kind = kind; nodes.push(nd);
        }
        function look(kind) {
            if (kind === "dark") return { fill: mixc(A, BLACK, 0.25), text: [1, 1, 1], icon: [0.9, 1, 0.94], border: null };
            if (kind === "neutral") return { fill: hex("#EEEFE8"), text: mixc(A, BLACK, 0.82), icon: mixc(A, BLACK, 0.7), border: mixc(A, WHITE, 0.75) };
            return { fill: mixc(A, WHITE, 0.62), text: mixc(A, BLACK, 0.75), icon: mixc(A, BLACK, 0.55), border: mixc(A, WHITE, 0.7) };
        }
        // camera: a null that glides so everything shown so far stays centred
        var cam = nullLayer(comp, "Roadmap Camera");
        function centreOf(k) {
            var l = 1e9, r = -1e9, tp = 1e9, b = -1e9;
            for (var q = 0; q <= k; q++) { l = Math.min(l, nodes[q].left); r = Math.max(r, nodes[q].right); tp = Math.min(tp, nodes[q].y - ph / 2); b = Math.max(b, nodes[q].y + ph / 2); }
            return [(l + r) / 2, (tp + b) / 2, r - l, b - tp];
        }
        var all = centreOf(nodes.length - 1), fit = Math.min(1, 0.88 * W / all[2], 0.86 * H / all[3]);
        tr(cam, "ADBE Scale").setValue([fit * 100, fit * 100]);
        var camKeys = [[0, [W / 2 - centreOf(0)[0] * fit, H / 2 - centreOf(0)[1] * fit]]];
        for (var k2 = 1; k2 < nodes.length; k2++) {
            var cc = centreOf(k2), prev = camKeys[camKeys.length - 1][1];
            var glide = Math.min(0.9, (k2 + 1 < nodes.length ? tl[k2 + 1].conn : total) - tl[k2].conn - 0.05);
            camKeys.push([tl[k2].conn, prev]);
            camKeys.push([tl[k2].conn + Math.max(0.1, glide), [W / 2 - cc[0] * fit, H / 2 - cc[1] * fit]]);
        }
        keys(tr(cam, "ADBE Position"), camKeys, "smooth");
        var lineC = mixc(A, BLACK, 0.25), layers = [];
        function own(l) { parentTo(l, cam); layers.push(l); return l; }
        // connector lines with a dot that keeps travelling down each line
        for (var m = 1; m < nodes.length; m++) {
            var P = nodes[m - 1], Cn = nodes[m], pts;
            if (dir === "row") pts = [[P.right, P.y], [Cn.left, Cn.y]];
            else if (dir === "down") { var sx = P.left - ph * 0.35; pts = [[P.left + ph * 0.3, P.y + ph / 2], [sx, P.y + ph / 2], [sx, Cn.y], [Cn.left, Cn.y]]; }
            else { var sx2 = sgn > 0 ? P.left + ph * 0.65 : P.right - ph * 0.65; pts = [[sx2, P.y + ph / 2], [sx2, Cn.y], [sgn > 0 ? Cn.left : Cn.right, Cn.y]]; }
            var ln = own(shapeLayer(comp, "Line " + m)), lg = group(ln, "Line");
            addPath(lg, shapePath(pts, false, false)); addStroke(lg, lineC, Math.max(1, ph * 0.026), true);
            try { tr(ln, "ADBE Anchor Point").setValue([0, 0]); } catch (e1) {}
            setPos(ln, [0, 0]);
            keys(addTrim(lg).property("ADBE Vector Trim End"), [[tl[m].conn, 0], [tl[m].connEnd, 100]], "smooth");
            if (o.dot) {
                var dt = own(shapeLayer(comp, "Dot " + m)), dg = group(dt, "Dot");
                addEllipse(dg, ph * 0.14, ph * 0.14); addFill(dg, lineC);
                var ptsS = []; for (var q2 = 0; q2 < pts.length; q2++) ptsS.push("[" + r3(pts[q2][0]) + "," + r3(pts[q2][1]) + "]");
                var core = "var P=[" + ptsS.join(",") + "],c0=" + r3(tl[m].conn) + ",c1=" + r3(tl[m].connEnd) + ",TRIP=" + r3(o.trip) + ",REST=0.15;" +
                    "var L=[],T=0;for(var j=1;j<P.length;j++){var dx=P[j][0]-P[j-1][0],dy=P[j][1]-P[j-1][1],dd=Math.sqrt(dx*dx+dy*dy);L.push(dd);T+=dd;}" +
                    "function sm(u){return u<0.5?4*u*u*u:1-Math.pow(-2*u+2,3)/2;}var f=0,show=1;if(time<c0){show=0;}else if(time<c1){f=sm(Math.min(1,(time-c0)/Math.max(0.01,c1-c0)));}else{var cyc=TRIP+REST,v=((time-c1)%cyc)/TRIP;if(v>1){show=0;f=1;}else f=sm(v);}";
                expr(tr(dt, "ADBE Position"), core + "var w=T*f,run=0,out=P[P.length-1];for(var j2=1;j2<P.length;j2++){if(run+L[j2-1]>=w){var q=(w-run)/Math.max(0.001,L[j2-1]);out=[P[j2-1][0]+(P[j2][0]-P[j2-1][0])*q,P[j2-1][1]+(P[j2][1]-P[j2-1][1])*q];break;}run+=L[j2-1];}out");
                expr(tr(dt, "ADBE Opacity"), core + "show*100");
            }
        }
        // pills, icons and typed text (made last so they sit above the lines and dots)
        for (var r = 0; r < nodes.length; r++) {
            var nd2 = nodes[r], lk = look(nd2.kind), T2 = tl[r];
            var pill = own(shapeLayer(comp, "Pill " + (r + 1))), pg = group(pill, "Pill");
            addRect(pg, nd2.w, ph, ph / 2 * o.round / 100, sgn > 0 ? [nd2.w / 2, 0] : [-nd2.w / 2, 0]);
            if (lk.border) addStroke(pg, lk.border, Math.max(1, ph * 0.025));
            var pf = addFill(pg, lk.fill);
            keys(pf.property("ADBE Vector Fill Color"), [[T2.pill + pillT * 0.3, [0.81, 0.83, 0.82]], [T2.pill + pillT, lk.fill]], "smooth");
            try { tr(pill, "ADBE Anchor Point").setValue([0, 0]); } catch (e2) {}
            setPos(pill, [sgn > 0 ? nd2.left : nd2.right, nd2.y]);
            keys(tr(pill, "ADBE Scale"), [[T2.pill, [o.growFrom, 100]], [T2.pill + pillT * 0.7, [100, 100]]], "smooth");
            keys(tr(pill, "ADBE Opacity"), [[T2.pill, 0], [T2.pill + pillT * 0.45, 100]], "smooth");
            if (o.icon) {
                var icons = ["○••", "•○•", "••○"];
                var ic = own(text(comp, icons[r % 3], { size: ph * 0.3, font: o.font, color: lk.icon, justify: "left", name: "Icon " + (r + 1) }));
                setPos(ic, [nd2.left + pad, nd2.y]);
                keys(tr(ic, "ADBE Opacity"), [[T2.type - 0.12, 0], [T2.type + 0.13, 100]], "smooth");
            }
            var tx = own(text(comp, nd2.text, { size: fs, font: o.font, color: lk.text, justify: "left", name: "Step " + (r + 1) }));
            setPos(tx, [nd2.left + pad + (o.icon ? iconW + ph * 0.12 : 0), nd2.y]);
            expr(tx.property("ADBE Text Properties").property("ADBE Text Document"),
                "var n=Math.floor((time-" + r3(T2.type) + ")*" + r3(o.cps) + ");n<=0?'':value.substr(0,n)");
        }
        cam.moveToBeginning();
        return comp;
    }

    // =============================================================== 06 SaaS gradient transition
    var GT_STYLES = { "Dreamy": ["#2B1B5A", "#C26BFF", "#FFE3F1"], "Sunset": ["#3A0F2E", "#FF6B4A", "#FFE0B3"], "Ocean": ["#062A4D", "#2EA6FF", "#D6F4FF"], "Mono": ["#111111", "#888888", "#FFFFFF"] };
    function footLayer(comp, path, fallbackA, fallbackB, name) {
        var item = importFile(path), l;
        if (item) { l = comp.layers.add(item); tr(l, "ADBE Scale").setValue(coverScale(item, comp.width, comp.height)); setPos(l, [comp.width / 2, comp.height / 2]); }
        else l = placeholder(comp, comp.width, comp.height, fallbackA, fallbackB, name + " (placeholder)");
        l.name = name; return l;
    }
    function buildGradient(o) {
        var W = o.size[0], H = o.size[1], hold = o.hold, D = o.dur, total = hold * 2 + D;
        var comp = newComp(uname("06 SaaS gradient transition"), W, H, total, o.fps);
        var st = hexes(GT_STYLES[o.style] || GT_STYLES.Dreamy);
        var A = footLayer(comp, o.fileA, "#FFB199", "#FF0844", "Photo 1");
        var B = footLayer(comp, o.fileB, "#A1C4FD", "#6840FF", "Photo 2");
        function map(l, from, to, t0, t1) {
            var e = fx(l, "ADBE Tritone", { "Highlights": st[2], "Midtones": st[1], "Shadows": st[0] });
            if (e) { var bp = findp(e, "Blend With Original"); if (bp) keys(bp, [[t0, from], [t1, to]], "smooth"); }
            var bl = fx(l, "ADBE Box Blur2", { "Iterations": 2 });
            if (bl) { var rp = findp(bl, "Blur Radius"); if (rp) keys(rp, from === 100 ? [[t0, 0], [t1, Math.min(W, H) * 0.03]] : [[t0, Math.min(W, H) * 0.03], [t1, 0]], "smooth"); }
        }
        map(A, 100, 0, hold, hold + D * 0.55);
        map(B, 0, 100, hold + D * 0.45, hold + D);
        keys(tr(B, "ADBE Opacity"), [[hold + D * 0.25, 0], [hold + D * 0.6, 100]], "smooth");
        var leak = solid(comp, [1, 1, 1], "Light leak");
        fx(leak, "ADBE Ramp", { "Start of Ramp": [W * 0.3, H * 0.35], "Start Color": [1, 1, 1], "End of Ramp": [W * 0.95, H], "End Color": [0, 0, 0], "Ramp Shape": 2 });
        try { leak.blendingMode = BlendingMode.SCREEN; } catch (e) {}
        keys(tr(leak, "ADBE Opacity"), [[hold, 0], [hold + D * 0.5, 55], [hold + D, 0]], "smooth");
        return comp;
    }

    // =============================================================== 07 SaaS pixel transition
    function buildPixel(o) {
        var W = o.size[0], H = o.size[1];
        var a0 = o.holdA, a1 = a0 + o.dur, b0 = a1 + o.holdB, b1 = b0 + o.dur, total = o.back ? b1 + 0.8 : a1 + o.holdB;
        var comp = newComp(uname("07 SaaS pixel transition"), W, H, total, o.fps);
        footLayer(comp, o.fileA, "#5CB4F0", "#1F5FA8", "Photo 1");
        var B = footLayer(comp, o.fileB, "#FF8FB8", "#E8467E", "Photo 2");
        var ox = W * o.ox / 100, oy = H * o.oy / 100;
        var Rmax = Math.max(Math.sqrt(ox * ox + oy * oy), Math.sqrt((W - ox) * (W - ox) + oy * oy), Math.sqrt(ox * ox + (H - oy) * (H - oy)), Math.sqrt((W - ox) * (W - ox) + (H - oy) * (H - oy))) * 1.1;
        var band = Math.min(W, H) * 0.12;
        function circle(r) { r = Math.max(1, r); return ellipsePath(ox, oy, r, r); }
        // the new image grows inside a circle from the start point (and shrinks back if chosen)
        var bm = mask(B, circle(1), null, band * 0.3), bk = [[a0, circle(1)], [a1, circle(Rmax)]];
        if (o.back) { bk.push([b0, circle(Rmax)]); bk.push([b1, circle(1)]); }
        keys(bm.property("ADBE Mask Shape"), bk, "smooth");
        // a glowing ring of pixel blocks rides the edge of the circle
        var ring = solid(comp, [1, 1, 1], "Pixel ring"); ring.adjustmentLayer = true;
        var outer = mask(ring, circle(band), null, 0), inner = mask(ring, circle(1), MaskMode.SUBTRACT, 0);
        var ko = [[a0, circle(band * 0.6)], [a1, circle(Rmax + band)]], ki = [[a0, circle(1)], [a1, circle(Rmax)]];
        if (o.back) { ko.push([b0, circle(Rmax + band)]); ko.push([b1, circle(band * 0.6)]); ki.push([b0, circle(Rmax)]); ki.push([b1, circle(1)]); }
        keys(outer.property("ADBE Mask Shape"), ko, "smooth"); keys(inner.property("ADBE Mask Shape"), ki, "smooth");
        fx(ring, "ADBE Mosaic", { "Horizontal Blocks": Math.max(2, Math.round(W / o.block)), "Vertical Blocks": Math.max(2, Math.round(H / o.block)) });
        fx(ring, "ADBE Block Dissolve", { "Transition Completion": 30, "Block Width": o.block, "Block Height": o.block, "Feather": 0 });
        fx(ring, "ADBE Tint", { "Map Black To": mixc(hex(o.glow), BLACK, 0.4), "Map White To": mixc(hex(o.glow), WHITE, 0.55), "Amount to Tint": 45 });
        fx(ring, "ADBE Glo2", { "Glow Threshold": 45, "Glow Radius": r3(o.block * 0.9), "Glow Intensity": 1.1 });
        var rk = [[a0 - 0.05, 0], [a0 + 0.1, 100], [a1 - 0.1, 100], [a1 + 0.05, 0]];
        if (o.back) { rk.push([b0 - 0.05, 0]); rk.push([b0 + 0.1, 100]); rk.push([b1 - 0.1, 100]); rk.push([b1 + 0.05, 0]); }
        keys(tr(ring, "ADBE Opacity"), rk, "linear");
        return comp;
    }

    // =============================================================== 08 Photo carousel
    function buildCarousel(o) {
        var W = o.size[0], H = o.size[1], comp = newComp(uname("08 Photo carousel"), W, H, o.loop * o.repeats, o.fps);
        if (o.bg !== "Transparent") solid(comp, hex({ "Light grey": "#D6D6D6", "White": "#FFFFFF", "Dark": "#151313", "Anvora purple": "#6840FF", "Anvora green": "#A1FF62" }[o.bg] || "#D6D6D6"), "Background");
        var m = Math.min(W, H), n = Math.max(1, Math.round(o.tiles)), S = m * o.tileSize / 100;
        var ctrl = nullLayer(comp, "Carousel Controls");
        ctl(ctrl, "slider", "Shape size (px)", r3(m * o.spread / 100 / 2));
        ctl(ctrl, "slider", "Turns per loop", o.turns);
        ctl(ctrl, "slider", "Loop length (s)", o.loop);
        ctl(ctrl, "slider", "Tile scale (%)", 100);
        ctl(ctrl, "slider", "Pulse (%)", o.motion === "Pulse" ? 18 : 0);
        ctl(ctrl, "check", "Tiles turn with the shape", o.motion === "Orbit + turn" ? 1 : 0);
        var shp = { "Circle": "circle", "Square": "square", "Triangle": "tri", "Hexagon": "hex", "Star": "star", "Heart": "heart" }[o.shape] || "circle";
        var items = [];
        for (var f = 0; f < o.files.length; f++) { var it = importFile(o.files[f]); if (it) items.push(it); }
        var hues = ["#FF8A65", "#FFD54F", "#81C784", "#4FC3F7", "#9575CD", "#F06292", "#4DB6AC", "#FFB74D", "#7986CB"];
        var PT = "function poly(f,N,inner){var V=[];for(var j=0;j<N;j++){var an=-Math.PI/2+j*2*Math.PI/N;var rr=(inner>0&&j%2==1)?inner:1;V.push([Math.cos(an)*rr,Math.sin(an)*rr]);}var s=(f%1+1)%1*N;var k=Math.floor(s)%N;var q=s-Math.floor(s);var a=V[k],b=V[(k+1)%N];return [a[0]+(b[0]-a[0])*q,a[1]+(b[1]-a[1])*q];}" +
            "function pt(f){var a=f*Math.PI*2-Math.PI/2;" +
            ({ circle: "return [Math.cos(a),Math.sin(a)];", square: "return poly(f+0.125,4,0);", tri: "return poly(f,3,0);", hex: "return poly(f,6,0);", star: "return poly(f,10,0.45);",
               heart: "var t=f*Math.PI*2;return [16*Math.pow(Math.sin(t),3)/17,-(13*Math.cos(t)-5*Math.cos(2*t)-2*Math.cos(3*t)-Math.cos(4*t))/17];" })[shp] + "}";
        for (var i = 0; i < n; i++) {
            var l;
            if (items.length) {
                var item = items[i % items.length]; l = comp.layers.add(item);
                var side = Math.min(item.width, item.height);
                mask(l, rrPath(item.width / 2, item.height / 2, side, side, side * o.corner / 100 * 2), null, 0);
                var k = S / side * 100; tr(l, "ADBE Scale").setValue([k, k]);
                l.name = "Tile " + (i + 1);
            } else {
                l = placeholder(comp, Math.round(S), Math.round(S), hues[i % hues.length], hues[(i + 3) % hues.length], "Tile " + (i + 1));
                mask(l, rrPath(S / 2, S / 2, S, S, S * o.corner / 100 * 2), null, 0);
            }
            if (o.shadow) fx(l, "ADBE Drop Shadow", { "Opacity": 35, "Direction": 180, "Distance": r3(S * 0.04), "Softness": r3(S * 0.12) });
            var pre = "var c=thisComp.layer('Carousel Controls');function g(n){return c.effect(n)(1);}" + PT +
                "var L=Math.max(0.1,g('Loop length (s)')),f=" + r3(i / n) + "+time/L*g('Turns per loop');var R=g('Shape size (px)')*(1+g('Pulse (%)')/100*Math.sin(time/L*Math.PI*2+" + r3(i / n * Math.PI * 2) + "));";
            expr(tr(l, "ADBE Position"), pre + "var p=pt(f);[" + W / 2 + "+p[0]*R," + H / 2 + "+p[1]*R]");
            expr(tr(l, "ADBE Rotate Z"), pre + "g('Tiles turn with the shape')==1?f*360:0");
            expr(tr(l, "ADBE Scale"), "var s=thisComp.layer('Carousel Controls').effect('Tile scale (%)')(1)/100;[value[0]*s,value[1]*s]");
        }
        ctrl.moveToBeginning();
        return comp;
    }

    // =============================================================== 09 Phone showcase
    function iconPath(kind, s) {        // simple line icons, centred on 0,0
        var k = s;
        if (kind === "heart") {
            var h = new Shape();
            h.vertices = [[0, k * 0.4], [-k * 0.5, -k * 0.1], [0, -k * 0.25], [k * 0.5, -k * 0.1]];
            h.outTangents = [[-k * 0.25, -k * 0.2], [0, -k * 0.35], [k * 0.2, -k * 0.3], [0, k * 0.25]];
            h.inTangents = [[k * 0.25, -k * 0.2], [0, k * 0.25], [-k * 0.2, -k * 0.3], [0, -k * 0.35]];
            h.closed = true; return h;
        }
        if (kind === "send") return shapePath([[-k * 0.5, -k * 0.35], [k * 0.5, -k * 0.45], [-k * 0.05, k * 0.5], [-k * 0.12, -k * 0.05]], true, false);
        if (kind === "home") return shapePath([[-k * 0.42, -k * 0.05], [0, -k * 0.45], [k * 0.42, -k * 0.05], [k * 0.42, k * 0.42], [-k * 0.42, k * 0.42]], true, false);
        return null;
    }
    function buildPhone(o) {
        var W = o.size[0], H = o.size[1], SW = 1080, SH = 1920, name = uname("09 Phone showcase");
        var caps = lines(o.captions), capStart = o.zoomAt + o.zoomDur * 0.6, t = capStart, sched = [];
        for (var i = 0; i < caps.length; i++) { var nw = caps[i].split(/\s+/).length, inT = nw / Math.max(0.5, o.wps); sched.push({ text: caps[i], start: t, end: t + inT + o.capHold, n: nw }); t += inT + o.capHold + 0.1; }
        var total = Math.max(o.zoomAt + o.zoomDur, sched.length ? sched[sched.length - 1].end + 0.2 : 0) + o.endHold;
        // --- the phone screen: video, a soft dark gradient, the app interface and captions
        var screen = newComp(name + " · screen", SW, SH, total, o.fps);
        var foot = importFile(o.file), fl;
        if (foot) { fl = screen.layers.add(foot); tr(fl, "ADBE Scale").setValue(coverScale(foot, SW, SH)); setPos(fl, [SW / 2, SH / 2]); fl.name = "Your video"; }
        else { fl = placeholder(screen, SW, SH, "#2b1410", "#3a3a3e", "Your video (placeholder)"); }
        var shade = solid(screen, [0, 0, 0], "Bottom shade");
        mask(shade, rrPath(SW / 2, SH * 0.9, SW * 1.4, SH * 0.6, 0), null, SH * 0.18);
        tr(shade, "ADBE Opacity").setValue(60);
        if (o.ui) {
            var ui = newComp(name + " · app interface", SW, SH, total, o.fps), u = SW / 100, white = [1, 1, 1];
            text(ui, o.uiTitle, { size: u * 4.4, font: o.font, color: white, justify: "left", pos: [u * 6, u * 8], name: "Top label" });
            var cam = shapeLayer(ui, "Camera icon"), cg = group(cam); addRect(cg, u * 5.2, u * 3.9, u * 0.9); addEllipse(cg, u * 2.2, u * 2.2); addStroke(cg, white, u * 0.45); setPos(cam, [u * 92, u * 8]);
            // side buttons: an even column stacked above the username row
            var by = SH - u * (o.nav ? 31 : 20), iconS = u * 6.6, lab = u * 2.8, gap = u * 5, rx = SW - u * 8;
            var rail = [["heart", o.likes], ["bubble", o.comments], ["send", o.shares], ["dots", ""]], hts = [], sum = 0;
            for (var r = 0; r < rail.length; r++) { var hh = (rail[r][0] === "dots" ? iconS * 0.4 : iconS) + (rail[r][1] ? lab * 1.6 : 0); hts.push(hh); sum += hh; }
            var y = by + u * 2 - sum - gap * (rail.length - 1);
            for (var r2 = 0; r2 < rail.length; r2++) {
                var ih = rail[r2][0] === "dots" ? iconS * 0.4 : iconS, il = shapeLayer(ui, "Button · " + rail[r2][0]), ig = group(il);
                if (rail[r2][0] === "bubble") { addEllipse(ig, iconS * 0.9, iconS * 0.9); addStroke(ig, white, u * 0.45); }
                else if (rail[r2][0] === "dots") { addEllipse(ig, u * 0.9, u * 0.9, [-iconS * 0.3, 0]); addEllipse(ig, u * 0.9, u * 0.9, [0, 0]); addEllipse(ig, u * 0.9, u * 0.9, [iconS * 0.3, 0]); addFill(ig, white); }
                else { addPath(ig, iconPath(rail[r2][0], iconS)); addStroke(ig, white, u * 0.45, true); }
                setPos(il, [rx, y + ih / 2]);
                if (rail[r2][1]) text(ui, rail[r2][1], { size: lab, font: o.font, color: white, pos: [rx, y + ih + lab * 0.95], name: "Count · " + rail[r2][0] });
                y += hts[r2] + gap;
            }
            var av = shapeLayer(ui, "Avatar"), ag = group(av); addEllipse(ag, u * 5.6, u * 5.6); addFill(ag, white); setPos(av, [u * 8, by]);
            text(ui, o.uiUser, { size: u * 3.2, font: o.font, color: white, justify: "left", pos: [u * 13, by], name: "Username" });
            text(ui, o.uiCaption, { size: u * 3, font: o.font, color: [0.85, 0.85, 0.85], justify: "left", pos: [u * 5, by + u * 7], name: "Post caption" });
            text(ui, "♪ " + o.uiAudio, { size: u * 2.6, font: o.font, color: [0.85, 0.85, 0.85], justify: "left", pos: [u * 5, by + u * 13], name: "Audio line" });
            var acc = shapeLayer(ui, "Accent square"), acg = group(acc); addRect(acg, u * 6, u * 6, u * 1.2); addFill(acg, hex(o.accent)); setPos(acc, [u * 92, by + u * 13]);
            if (o.nav) {
                var ny = SH - u * 7, nav = shapeLayer(ui, "Menu bar"), ng = group(nav); addRect(ng, SW, u * 13, 0); addFill(ng, [0, 0, 0], 35); setPos(nav, [SW / 2, ny]);
                var kinds = ["home", "search", "play", "bag"];
                for (var q = 0; q < 4; q++) {
                    var nl = shapeLayer(ui, "Menu · " + kinds[q]), nG = group(nl);
                    if (kinds[q] === "home") addPath(nG, iconPath("home", u * 5.6));
                    else if (kinds[q] === "search") { addEllipse(nG, u * 3.6, u * 3.6, [-u * 0.4, -u * 0.4]); addPath(nG, shapePath([[u * 1, u * 1], [u * 2.5, u * 2.5]], false, false)); }
                    else addRect(nG, u * 4.6, u * (kinds[q] === "bag" ? 3.8 : 4.6), u * 1);
                    addStroke(nG, white, u * 0.45, true); setPos(nl, [u * (10 + q * 20), ny]);
                }
                var me = shapeLayer(ui, "Menu · profile"), mg = group(me); addEllipse(mg, u * 5.2, u * 5.2); addFill(mg, white); setPos(me, [u * 90, ny]);
            }
            var uil = screen.layers.add(ui); uil.name = "App interface";
            keys(tr(uil, "ADBE Opacity"), [[o.zoomAt + o.zoomDur * (1 - o.uiFade / 100), 0], [o.zoomAt + o.zoomDur, 100]], "smooth");
        }
        // captions: each phrase builds up word by word
        for (var c = 0; c < sched.length; c++) {
            var S0 = sched[c], cl = text(screen, S0.text, { size: SW * o.capSize / 1000, font: o.font, color: hex(o.capColor), pos: [SW / 2, SH * o.capY / 100], name: "Caption " + (c + 1) });
            cl.inPoint = S0.start; cl.outPoint = Math.min(total, S0.end + 0.25);
            expr(cl.property("ADBE Text Properties").property("ADBE Text Document"),
                "var w=value.split(' ');var n=Math.min(w.length,Math.floor((time-" + r3(S0.start) + ")*" + r3(o.wps) + ")+1);w.slice(0,Math.max(1,n)).join(' ')");
            keys(tr(cl, "ADBE Opacity"), [[S0.start, 0], [S0.start + 0.25, 100], [S0.end, 100], [S0.end + 0.2, 0]], "smooth");
            fx(cl, "ADBE Drop Shadow", { "Opacity": 45, "Distance": 0, "Softness": r3(SW * 0.02) });
        }
        // --- the main comp: dark ring-glow background and the screen zooming out into a phone
        var comp = newComp(name, W, H, total, o.fps);
        if (o.bg !== "Transparent") {
            var bgc = o.bg === "Custom colour" ? hex(o.bgColor) : hex("#121413");
            solid(comp, bgc, "Background");
            var ring = solid(comp, [1, 1, 1], "Ring glow");
            fx(ring, "ADBE Ramp", { "Start of Ramp": [W / 2, H / 2], "Start Color": [0.24, 0.25, 0.24], "End of Ramp": [W / 2 + Math.min(W, H) * 0.75, H / 2], "End Color": bgc, "Ramp Shape": 2 });
            tr(ring, "ADBE Opacity").setValue(clamp(o.ring, 0, 100));
        }
        var sl = comp.layers.add(screen); sl.name = "Phone screen";
        var full = Math.max(W / SW, H / SH) * 100, fin = H * o.phoneH / 100 / SH * 100, z0 = o.zoomAt, z1 = o.zoomAt + o.zoomDur;
        keys(tr(sl, "ADBE Scale"), [[z0, [full, full]], [z1, [fin, fin]]], [6, 85]);
        var rad = SW * 0.09, mk = mask(sl, rrPath(SW / 2, SH / 2, SW, SH, 0), null, 0);
        keys(mk.property("ADBE Mask Shape"), [[z0, rrPath(SW / 2, SH / 2, SW, SH, 0)], [z1, rrPath(SW / 2, SH / 2, SW, SH, rad)]], [6, 85]);
        var sh = fx(sl, "ADBE Drop Shadow", { "Distance": r3(SW * 0.04 * fin / 100), "Softness": r3(SW * 0.12 * fin / 100), "Direction": 180 });
        if (sh) { var so = findp(sh, "Opacity"), sMax = 100; try { if (so.hasMax && so.maxValue > 100) sMax = so.maxValue; } catch (e5) {} if (so) keys(so, [[z0, 0], [z1, 70 * sMax / 100]], "smooth"); }
        var edge = shapeLayer(comp, "Phone edge"), eg = group(edge); addPath(eg, rrPath(0, 0, SW, SH, rad)); addStroke(eg, [1, 1, 1], 6);
        parentTo(edge, sl); setPos(edge, [SW / 2, SH / 2]);
        keys(tr(edge, "ADBE Opacity"), [[z0, 0], [z1, 35]], "smooth");
        if (o.zoomBack) {
            var zb0 = total - o.zoomDur, sp = tr(sl, "ADBE Scale");
            sp.setValueAtTime(zb0, [fin, fin]); sp.setValueAtTime(total, [full, full]);
        }
        return comp;
    }

    // =============================================================== the nine animations and their options
    var SIZES = ["16:9 · 1920×1080", "9:16 · 1080×1920", "1:1 · 1080×1080", "4:5 · 1080×1350"];
    function sizeField(def) { var s = SIZES.slice(0); for (var i = 0; i < s.length; i++) if (s[i].indexOf(def) === 0) { s.splice(i, 1); s.unshift(SIZES[i]); } return { k: "size", l: "Size", t: "list", v: s }; }
    var FPS = { k: "fps", l: "Frame rate", t: "num", d: 30 };
    var FONT = { k: "font", l: "Font (PostScript name)", t: "text", d: "Arial-BoldMT" };
    var ANIMS = [
        { id: "ribbons", name: "01 · Flowing ribbons", build: buildRibbons, fields: [sizeField("16:9"), FPS, { k: "dur", l: "Length (seconds)", t: "num", d: 15 },
            { k: "palette", l: "Colours", t: "list", v: ["Original", "Anvora brand", "Ocean", "Night"] }, { k: "bands", l: "Number of ribbons", t: "num", d: 16 },
            { k: "period", l: "Seconds per pinch-and-bow", t: "num", d: 6 }, { k: "thick", l: "Ribbon thickness (%)", t: "num", d: 100 },
            { k: "glow", l: "Soft glow", t: "bool", d: true }, { k: "transparent", l: "Transparent background", t: "bool", d: false }] },
        { id: "chroma", name: "02 · Cinematic chromatic background", build: buildChroma, fields: [sizeField("16:9"), FPS, { k: "dur", l: "Length (seconds)", t: "num", d: 8 },
            { k: "look", l: "Look", t: "list", v: ["Chrome", "Holographic", "Gold", "Ice", "Anvora", "Ember"] }, { k: "split", l: "Chromatic split (%)", t: "num", d: 1.2 },
            { k: "speed", l: "Flow speed", t: "num", d: 1 }, { k: "grain", l: "Film grain (0–100)", t: "num", d: 30 },
            { k: "showText", l: "Text on top", t: "bool", d: true }, { k: "title", l: "Title", t: "text", d: "CHROMATIC" }, { k: "sub", l: "Subtitle", t: "text", d: "background" }, FONT,
            { k: "transparent", l: "Transparent background (light only)", t: "bool", d: false }] },
        { id: "kinetic", name: "03 · Kinetic text", build: buildKinetic, fields: [sizeField("16:9"), FPS,
            { k: "scenes", l: "Scenes: text | style | size  (styles: blur, rise, slide, pop, type · sizes: big, medium, small · *star* a word to colour the scene · / for a new line)", t: "multi",
              d: "Text | blur | big\nAnimate your *text* | rise | medium\nScene by scene | slide | medium\nPop! | pop | big\nTyped out, letter by letter | type | small" },
            { k: "palette", l: "Colours", t: "list", v: ["Sunset", "Anvora", "Mono"] }, { k: "bg", l: "Background", t: "list", v: ["Soft pastel", "White", "Dark", "Transparent"] },
            { k: "textSize", l: "Text size (%)", t: "num", d: 100 }, { k: "speed", l: "Speed", t: "num", d: 1 }, FONT] },
        { id: "textwheel", name: "04 · Text carousel", build: buildTextCarousel, fields: [sizeField("16:9"), FPS,
            { k: "words", l: "Words (one per line)", t: "multi", d: "Introducing\nWrite anything\nVery easy\nElegant\nModern\nSmooth\nDesign\nFresh\nBold\nDownload\nBelieve\nYes it’s\nOnly for you\nBuild for\nText Carousel" },
            { k: "layout", l: "Layout", t: "list", v: ["Circle (opens right)", "Circle (opens left)", "Straight line (vertical)", "Straight line (horizontal)"] },
            { k: "radius", l: "Circle radius (% of height)", t: "num", d: 72 }, { k: "spacing", l: "Angle between words (°)", t: "num", d: 11 },
            { k: "hold", l: "Pause on each word (s)", t: "num", d: 0.8 }, { k: "move", l: "Move to next word (s)", t: "num", d: 0.55 },
            { k: "fontSize", l: "Text size (% of height)", t: "num", d: 7 }, { k: "active", l: "Active word colour", t: "color", d: "#F0186E" }, { k: "inactive", l: "Other words colour", t: "color", d: "#8E8E8E" },
            { k: "pointer", l: "Show pointer", t: "bool", d: true }, { k: "bg", l: "Background", t: "list", v: ["Light grey grid", "White", "Dark", "Transparent"] }, FONT] },
        { id: "roadmap", name: "05 · Roadmap", build: buildRoadmap, fields: [sizeField("9:16"), FPS,
            { k: "steps", l: "Steps (one per line)", t: "multi", d: "what to learn\nwhat to practice\nwhen you’re ready" },
            { k: "layout", l: "Layout", t: "list", v: ["Stairs down to the right", "Stairs down to the left", "Straight down", "In a row"] },
            { k: "accent", l: "Main colour", t: "color", d: "#2F9A5F" },
            { k: "pattern", l: "Pill styles", t: "list", v: ["Light, dark, neutral", "Light and dark, alternating", "Light, last one dark", "All light", "All dark"] },
            { k: "pillH", l: "Pill height (% of short side)", t: "num", d: 12 }, { k: "stepX", l: "Sideways step (% of pill height)", t: "num", d: 150 }, { k: "stepY", l: "Downward step (% of pill height)", t: "num", d: 165 },
            { k: "round", l: "Corner roundness (%)", t: "num", d: 100 }, { k: "growFrom", l: "Pills grow from (% width)", t: "num", d: 55 },
            { k: "cps", l: "Typing speed (letters/s)", t: "num", d: 22 }, { k: "dot", l: "Travelling dots on the lines", t: "bool", d: true }, { k: "trip", l: "Dot trip time (s)", t: "num", d: 0.9 },
            { k: "icon", l: "Step dots icon", t: "bool", d: true }, { k: "bg", l: "Background", t: "list", v: ["Soft off-white", "White", "Dark", "Transparent"] }, FONT] },
        { id: "gradient", name: "06 · SaaS gradient transition", build: buildGradient, fields: [sizeField("16:9"), FPS,
            { k: "fileA", l: "First photo or video", t: "file" }, { k: "fileB", l: "Second photo or video", t: "file" },
            { k: "style", l: "Gradient colours", t: "list", v: ["Dreamy", "Sunset", "Ocean", "Mono"] },
            { k: "hold", l: "Hold before and after (s)", t: "num", d: 0.75 }, { k: "dur", l: "Transition length (s)", t: "num", d: 2.2 }] },
        { id: "pixel", name: "07 · SaaS pixel transition", build: buildPixel, fields: [sizeField("16:9"), FPS,
            { k: "fileA", l: "First photo or video", t: "file" }, { k: "fileB", l: "Second photo or video", t: "file" },
            { k: "ox", l: "Start point across (%)", t: "num", d: 48 }, { k: "oy", l: "Start point down (%)", t: "num", d: 20 },
            { k: "block", l: "Block size (px)", t: "num", d: 40 }, { k: "glow", l: "Glow colour", t: "color", d: "#FF7AD9" },
            { k: "holdA", l: "Show the first (s)", t: "num", d: 1 }, { k: "dur", l: "Transition length (s)", t: "num", d: 2 }, { k: "holdB", l: "Show the second (s)", t: "num", d: 1.6 },
            { k: "back", l: "Transition back to the first", t: "bool", d: true }] },
        { id: "carousel", name: "08 · Photo carousel", build: buildCarousel, fields: [sizeField("1:1"), FPS,
            { k: "files", l: "Photos (pick several)", t: "files" },
            { k: "shape", l: "Shape", t: "list", v: ["Circle", "Square", "Triangle", "Hexagon", "Star", "Heart"] },
            { k: "motion", l: "Motion", t: "list", v: ["Spin", "Orbit + turn", "Pulse"] },
            { k: "tiles", l: "Tiles", t: "num", d: 9 }, { k: "tileSize", l: "Tile size (% of short side)", t: "num", d: 19 }, { k: "corner", l: "Corner roundness (%)", t: "num", d: 14 },
            { k: "spread", l: "Shape size (% of short side)", t: "num", d: 56 }, { k: "turns", l: "Turns per loop", t: "num", d: 1 }, { k: "loop", l: "Loop length (s)", t: "num", d: 5 },
            { k: "repeats", l: "Repeat loop (times)", t: "num", d: 1 }, { k: "shadow", l: "Shadows", t: "bool", d: true },
            { k: "bg", l: "Background", t: "list", v: ["Light grey", "White", "Dark", "Anvora purple", "Anvora green", "Transparent"] }] },
        { id: "phone", name: "09 · Phone showcase", build: buildPhone, fields: [sizeField("9:16"), FPS,
            { k: "file", l: "Your video or photo", t: "file" },
            { k: "captions", l: "Captions (one phrase per line)", t: "multi", d: "a month of high performing content\nfor just two hours of your time,\nevery single week" },
            { k: "capSize", l: "Caption size", t: "num", d: 80 }, { k: "capY", l: "Caption position down (%)", t: "num", d: 52 }, { k: "capColor", l: "Caption colour", t: "color", d: "#FFFFFF" },
            { k: "wps", l: "Words per second", t: "num", d: 3.2 }, { k: "capHold", l: "Hold each phrase (s)", t: "num", d: 0.8 },
            { k: "zoomAt", l: "Zoom starts at (s)", t: "num", d: 0.25 }, { k: "zoomDur", l: "Zoom length (s)", t: "num", d: 1.1 }, { k: "zoomBack", l: "Zoom back at the end", t: "bool", d: false },
            { k: "phoneH", l: "Phone height (% of frame)", t: "num", d: 70 },
            { k: "ui", l: "Show the app interface", t: "bool", d: true }, { k: "nav", l: "Bottom menu bar", t: "bool", d: true }, { k: "uiFade", l: "Interface fades in over last (% of zoom)", t: "num", d: 40 },
            { k: "uiTitle", l: "Top label", t: "text", d: "Reels" }, { k: "uiUser", l: "Username", t: "text", d: "username" }, { k: "uiCaption", l: "Post caption", t: "text", d: "Great content!" },
            { k: "uiAudio", l: "Audio line", t: "text", d: "Original audio" }, { k: "likes", l: "Likes", t: "text", d: "1,076" }, { k: "comments", l: "Comments", t: "text", d: "342" }, { k: "shares", l: "Shares", t: "text", d: "58" },
            { k: "accent", l: "Accent square colour", t: "color", d: "#EE6A2C" },
            { k: "bg", l: "Background", t: "list", v: ["Dark with soft ring", "Custom colour", "Transparent"] }, { k: "bgColor", l: "Custom background colour", t: "color", d: "#1B1A2E" },
            { k: "ring", l: "Ring glow (%)", t: "num", d: 55 }, { k: "endHold", l: "Hold at the end (s)", t: "num", d: 0.8 }, FONT] }
    ];

    // defaults → an options object (used by the panel and by scripted/automated runs)
    function defaults(anim) {
        var o = {};
        for (var i = 0; i < anim.fields.length; i++) {
            var f = anim.fields[i];
            if (f.t === "list") o[f.k] = f.v[0];
            else if (f.t === "files") o[f.k] = [];
            else if (f.t === "file") o[f.k] = "";
            else o[f.k] = f.d;
        }
        return o;
    }
    function normalise(anim, o) {
        var out = {};
        for (var i = 0; i < anim.fields.length; i++) {
            var f = anim.fields[i], v = o[f.k];
            if (f.t === "num") v = num(v, f.d);
            if (f.t === "bool") v = !!v;
            if (f.k === "size") v = sizeOf(String(v));
            out[f.k] = v;
        }
        out.fps = clamp(num(out.fps, 30), 1, 120);
        return out;
    }
    function build(anim, opts) {
        MISSING = [];
        var comp = null;
        app.beginUndoGroup("Anvora: " + anim.name);
        try { comp = anim.build(normalise(anim, opts)); }
        finally { app.endUndoGroup(); }
        if (comp) { try { comp.openInViewer(); } catch (e) {} }
        return comp;
    }

    // =============================================================== the panel
    function pickColour(hexStr) {
        try {
            if (typeof $.colorPicker === "function") {
                var c = hex(hexStr), v = $.colorPicker((Math.round(c[0] * 255) << 16) | (Math.round(c[1] * 255) << 8) | Math.round(c[2] * 255));
                if (v >= 0) { var s = v.toString(16); while (s.length < 6) s = "0" + s; return "#" + s.toUpperCase(); }
            }
        } catch (e) {}
        return hexStr;
    }
    function buildUI(host) {
        var win = (host instanceof Panel) ? host : new Window("palette", "Anvora Animations " + VERSION, undefined, { resizeable: true });
        win.orientation = "column"; win.alignChildren = ["fill", "top"]; win.spacing = 8; win.margins = 12;
        var head = win.add("group"); head.orientation = "column"; head.alignChildren = ["fill", "top"];
        head.add("statictext", undefined, "Anvora Animations " + VERSION);
        var dd = head.add("dropdownlist", undefined, []);
        for (var i = 0; i < ANIMS.length; i++) dd.add("item", ANIMS[i].name);
        var stack = win.add("group"); stack.orientation = "stack"; stack.alignChildren = ["fill", "top"];
        var pages = [], readers = [];
        for (var a = 0; a < ANIMS.length; a++) {
            var anim = ANIMS[a], pg = stack.add("panel", undefined, anim.name);
            pg.orientation = "column"; pg.alignChildren = ["fill", "top"]; pg.spacing = 4; pg.margins = [10, 14, 10, 10];
            var get = {};
            for (var j = 0; j < anim.fields.length; j++) get[anim.fields[j].k] = field(pg, anim.fields[j]);
            pg.visible = false; pages.push(pg); readers.push(get);
        }
        var go = win.add("button", undefined, "Create composition");
        var hint = win.add("statictext", undefined, "Fine-tune afterwards on the Controls layer (Effect Controls).", { multiline: true });
        dd.onChange = function () {
            for (var p = 0; p < pages.length; p++) pages[p].visible = (dd.selection && p === dd.selection.index);
            win.layout.layout(true);
        };
        go.onClick = function () {
            if (!dd.selection) return;
            var idx = dd.selection.index, anim = ANIMS[idx], o = {}, get = readers[idx];
            for (var k in get) if (get.hasOwnProperty(k)) o[k] = get[k]();
            var comp = null;
            try { comp = build(anim, o); }
            catch (err) { alert("Anvora Animations couldn’t finish " + anim.name + ":\n" + err.toString() + (err.line ? " (line " + err.line + ")" : "")); return; }
            if (MISSING.length) alert("Made “" + comp.name + "”.\n\nThis app didn’t provide a few things, so they were skipped:\n• " + MISSING.join("\n• "));
        };
        win.onResizing = win.onResize = function () { this.layout.resize(); };
        dd.selection = 0;
        win.layout.layout(true);
        if (win instanceof Window) { win.center(); win.show(); }
        return win;
    }
    function field(pg, f) {
        var g = pg.add("group"); g.orientation = f.t === "multi" ? "column" : "row"; g.alignChildren = ["fill", "center"]; g.spacing = 6;
        if (f.t === "bool") { var cb = g.add("checkbox", undefined, f.l); cb.value = !!f.d; return function () { return cb.value; }; }
        var lab = g.add("statictext", undefined, f.l, { multiline: f.t === "multi" }); if (f.t !== "multi") lab.preferredSize.width = 170;
        if (f.t === "multi") { var m = g.add("edittext", undefined, f.d, { multiline: true, scrolling: true }); m.preferredSize.height = 90; return function () { return m.text; }; }
        if (f.t === "list") { var d = g.add("dropdownlist", undefined, f.v); d.selection = 0; d.preferredSize.width = 170; return function () { return d.selection ? d.selection.text : f.v[0]; }; }
        if (f.t === "color") {
            var e = g.add("edittext", undefined, f.d); e.characters = 8;
            var b = g.add("button", undefined, "Pick…"); b.preferredSize.width = 50;
            b.onClick = function () { e.text = pickColour(e.text); };
            return function () { return e.text; };
        }
        if (f.t === "file" || f.t === "files") {
            var chosen = f.t === "files" ? [] : "", info = g.add("statictext", undefined, "None (uses a placeholder)"); info.characters = 18;
            var pb = g.add("button", undefined, "Choose…"); pb.preferredSize.width = 64;
            pb.onClick = function () {
                var r = f.t === "files" ? File.openDialog("Choose photos", undefined, true) : File.openDialog("Choose a photo or video");
                if (!r) return;
                if (f.t === "files") { chosen = []; for (var q = 0; q < r.length; q++) chosen.push(r[q].fsName); info.text = chosen.length + " chosen"; }
                else { chosen = r.fsName; info.text = r.displayName || r.name; }
            };
            return function () { return chosen; };
        }
        var t = g.add("edittext", undefined, String(f.d)); t.characters = f.t === "num" ? 8 : 18;
        return function () { return t.text; };
    }

    // =============================================================== start
    var api = { version: VERSION, animations: ANIMS, defaults: defaults, build: build, missing: function () { return MISSING.slice(0); } };
    if (thisObj && thisObj.__ANVORA_TEST__) { thisObj.__anvora = api; return; }   // used by automated tests
    try { buildUI(thisObj); }
    catch (err) { alert("Anvora Animations couldn’t open its panel:\n" + err.toString()); }

})(this);
