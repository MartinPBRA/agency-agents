const FULL = { maxWidth: "infinity", maxHeight: "infinity" };
const system = ({ ground = { light: "#FFFFFF", dark: "#1F1F1F" }, well = { light: "#F4F4F4", dark: "#2C2C2C" }, ink = { light: "#1A1A1A", dark: "#EFEFEF" }, gray = { light: "#1A1A1AB3", dark: "#EFEFEFB3" }, accent = ink } = {}) => {
  const t = (s, font, weight, o = {}) => Text(String(s), { font, weight, color: ink, lineLimit: 1, ...o }), pill = (label, color, { icon, font = 15, ...o }) => HStack({ spacing: 6, clip: "capsule", ...o }, icon ? Icon(icon, { font: 17, weight: "semibold", color }) : null, t(label, font, "semibold", { color, padding: { trailing: icon ? 4 : 0 } }));
  return { t, second: (s, font = 15, o = {}) => t(s, font, "regular", { color: gray, ...o }),
    main: (label, action, args, o) => Button({ action, args, hidden: o?.hidden }, pill(label, ground, { height: 36, padding: { horizontal: 14 }, background: accent, ...o, hidden: undefined })),
    root: { containerBackground: { linear: [ground, ground] }, tint: accent, color: ink, lineGap: 3, padding: 4, ...FULL } }; };
const DAY = 86400000;
const midnights = (now, n = 3) => Array.from({ length: n }, (_, i) => { const d = new Date(now); return { at: new Date(d.getFullYear(), d.getMonth(), d.getDate() + i + 1).getTime() + 1000, state: {} }; });

const P = (light, dark) => ({ light, dark }), LEFT = { maxWidth: "infinity", frameAlign: "leading" };
const { t, second, main, root } = system({ ground: P("#FFEFC9", "#2A1A10"), ink: P("#2A1A10", "#FBEBD2"), gray: P("#2A1A10B8", "#FBEBD2B8"), accent: P("#85451C", "#F0B27C") });

// The notebook. Each recipe opens its own page there.
const BOOK = "https://claude.ai/artifact/RXy5iPDhjARZ4ixjkcqyvt";
const pageOf = r => BOOK + "#receita-" + r.id;
const LANG = { "Português": "pt", "Español": "es", "English": "en" };
const WORDS = {
  pt: { today: "Receita de hoje", other: "Outra receita", all: "Mais receitas", ing: "Ingredientes", more: "e mais", book: "Caderno de receitas", open: "Abrir o caderno", plate: "Prato" },
  es: { today: "Receta de hoy", other: "Otra receta", all: "Más recetas", ing: "Ingredientes", more: "y más", book: "Cuaderno de recetas", open: "Abrir el cuaderno", plate: "Plato" },
  en: { today: "Recipe for today", other: "Another one", all: "More recipes", ing: "Ingredients", more: "and more", book: "Recipe notebook", open: "Open notebook", plate: "Dish" },
};
const settingsOf = ctx => ctx.settings ?? Object.fromEntries(Object.entries(widget.settings).map(([key, s]) => [key, s.default]));
const langOf = ctx => LANG[settingsOf(ctx).option] ?? "pt";
const list = ctx => ctx.state.recipes ?? [];
const pick = ctx => { const all = list(ctx), day = Math.floor((ctx.now - new Date(ctx.now).getTimezoneOffset() * 60000) / DAY); return all.length ? all[(day + ctx.state.skip) % all.length] : null; };
const say = (r, lang) => r.t[lang] ?? r.t.pt;

// A dish seen from above, flat, by the recipe's kind.
const dot = (d, x, y, r, fill) => Circle({ width: r * d, height: r * d, fill, offset: { x: x * d, y: y * d } });
const ring = (d, size, w, color) => Circle({ width: size * d, height: size * d, stroke: color, lineWidth: w * d });
const FOOD = {
  pudim: d => [ring(d, 0.47, 0.25, "#F2A93B"), ring(d, 0.4, 0.13, "#9A4512")],
  uva: d => [dot(d, 0, 0, 0.72, "#5A2A14"), ...[[-0.17, -0.12], [0.07, -0.2], [0.2, 0.03], [0.03, 0.18], [-0.18, 0.12]].map(([x, y]) => dot(d, x, y, 0.19, "#A3CF52"))],
  pave: d => [dot(d, 0, 0, 0.72, "#FFD9A0"), ...[[-0.15, -0.14], [0.15, -0.1], [0, 0.17]].map(([x, y]) => Path({ d: [["M", 0.5, 1], ["C", 0, 0.7, 0, 0.1, 0.5, 0.15], ["C", 1, 0.1, 1, 0.7, 0.5, 1], ["Z"]], fill: "#DB2B3D", width: 0.25 * d, height: 0.27 * d, offset: { x: x * d, y: y * d } }))],
  bolo: d => [dot(d, 0, 0, 0.72, "#E08A2E"), ...[[-0.15, -0.09], [0.15, -0.09], [0, 0.16]].map(([x, y]) => Circle({ width: 0.17 * d, height: 0.17 * d, stroke: "#FFE066", lineWidth: 0.09 * d, offset: { x: x * d, y: y * d } }))],
  belga: d => [dot(d, 0, 0, 0.74, "#C98B4A"), dot(d, 0, 0, 0.6, "#FFF1CF"), ...[[-0.14, -0.12, 25], [0.13, -0.1, -40], [0, 0.03, 70], [-0.12, 0.15, -15], [0.14, 0.13, 35]].map(([x, y, a]) => Capsule({ width: 0.17 * d, height: 0.06 * d, fill: "#D9A45F", rotation: a, offset: { x: x * d, y: y * d } }))],
  biscoito: d => [[0, -0.19], [-0.18, 0.12], [0.18, 0.12]].flatMap(([x, y]) => [dot(d, x, y, 0.34, "#E0A24E"), dot(d, x, y, 0.15, "#C2303A")]),
  torta: d => [dot(d, 0, 0, 0.74, "#E39A3B"), ...[-0.15, 0, 0.15].flatMap(k => [Capsule({ width: 0.58 * d, height: 0.06 * d, fill: "#FFD98A", offset: { x: 0, y: k * d } }), Capsule({ width: 0.06 * d, height: 0.58 * d, fill: "#FFD98A", offset: { x: k * d, y: 0 } })])],
  prato: d => [dot(d, 0, 0, 0.66, "#E8763A"), dot(d, -0.1, -0.08, 0.2, "#6FA544"), dot(d, 0.12, 0.08, 0.2, "#FFD36B")],
};
const dish = (kind, d, label) => ZStack({ width: d, height: d, label }, Circle({ width: d, height: d, fill: P("#FFFFFF", "#FFF7E8") }), (FOOD[kind] ?? FOOD.prato)(d));

const another = (w, o) => main(w.other, "next", undefined, { icon: "shuffle", ...o });
const hero = (r, x, w, many) => HStack({ spacing: 16, height: 122, ...LEFT },
  Link(pageOf(r), dish(r.kind, 98, w.plate)),
  VStack({ align: "leading", spacing: 0, ...FULL, frameAlign: "topLeading" },
    Link(pageOf(r), VStack({ align: "leading", spacing: 4, ...LEFT }, second(w.today, 15), t(x.title, x.title.length < 18 ? 28 : 20, "bold", { lineLimit: 2, minScale: 0.85, accentable: true, ...LEFT }))),
    Spacer({ minLength: 4 }), another(w, { hidden: !many })));
const row = (r, lang, height) => Link(pageOf(r), HStack({ spacing: 12, height, ...LEFT }, dish(r.kind, 36, null),
  VStack({ align: "leading", spacing: 4, ...LEFT }, t(say(r, lang).title, 13, "semibold"), second(say(r, lang).line, 13))));
const rows = (items, lang, w, height) => List({ id: "recipes", spacing: 0 }, Header({ height: 32 }, t(w.all, 17, "semibold", LEFT)), items.map(r => row(r, lang, height)));
const needs = (x, w, n) => { const cut = x.ing.length > n; return VStack({ align: "leading", spacing: 6, ...LEFT }, t(w.ing, 17, "semibold", { padding: { bottom: 2 } }), x.ing.slice(0, cut ? n - 1 : n).map(s => second(s, 15, LEFT)), cut ? second(w.more + " " + (x.ing.length - n + 1), 15, LEFT) : null); };

widget = {
  layout: 2,
  initialState: { skip: 0, recipes: null },
  refreshMinutes: 60,
  settings: { option: { title: "Idioma", type: "list", choices: ["Português", "Español", "English"], default: "Português" } },
  load(ctx) { const data = storage.get("data", null); if (data?.recipes) ctx.state.recipes = data.recipes; },
  timeline(ctx) { return midnights(ctx.now); },
  actions: { next(ctx) { ctx.state.skip = (ctx.state.skip + 1) % Math.max(1, list(ctx).length); } },
  render(ctx) {
    const f = ctx.family, lang = langOf(ctx), w = WORDS[lang], r = pick(ctx), many = list(ctx).length > 1;
    if (!r) return VStack({ ...root, spacing: 8 }, dish("prato", f === "small" ? 56 : f === "medium" ? 60 : 160, w.plate), Link(BOOK, VStack({ spacing: 4 }, t(w.book, f === "small" ? 13 : 17, "bold", { lineLimit: 2, textAlign: "center" }), second(w.open, 13))));
    const x = say(r, lang), others = list(ctx).filter(o => o.id !== r.id);
    if (f === "small") return VStack({ ...root, align: "leading", spacing: 0 },
      HStack({ align: "top", spacing: 0, ...LEFT }, dish(r.kind, 58, w.plate), Spacer({ minLength: 8 }),
        Button({ action: "next", hidden: !many, margin: { top: -4, trailing: -4 } }, Icon("shuffle", { label: w.other, font: 17, weight: "semibold", color: P("#FFEFC9", "#2A1A10"), width: 36, height: 36, background: P("#85451C", "#F0B27C"), clip: "circle" }))),
      Spacer({ minLength: 4 }), Link(pageOf(r), t(x.title, x.title.length < 25 ? 17 : 13, "bold", { lineLimit: 3, minScale: 0.86, accentable: true, height: 46, ...LEFT, frameAlign: "bottomLeading" })));
    if (f === "medium") return VStack({ ...root }, hero(r, x, w, many));
    if (f === "extraWide") return HStack({ ...root, align: "top", spacing: 32 }, VStack({ align: "leading", spacing: 16, ...FULL, frameAlign: "topLeading" }, hero(r, x, w, many), needs(x, w, 6)), VStack({ spacing: 0, ...FULL }, rows(others, lang, w, 56)));
    return VStack({ ...root, align: "leading", spacing: 16 }, hero(r, x, w, many), f === "extraLarge" ? needs(x, w, 5) : null, others.length ? rows(others, lang, w, f === "large" ? 48 : 56) : needs(x, w, 5));
  },
  extraWide: ctx => widget.render(ctx),
  lockScreen: {
    circular: ctx => VStack({ spacing: 0 }, Icon("fork-knife", { font: 24, style: "fill", label: WORDS[langOf(ctx)].book })),
    rectangular: ctx => { const w = WORDS[langOf(ctx)], r = pick(ctx); return VStack({ align: "leading", spacing: 0, ...LEFT }, Text(w.today, { font: 15, weight: "semibold", lineLimit: 1 }), Text(r ? say(r, langOf(ctx)).title : w.open, { font: 15, lineLimit: 2, minScale: 0.8, color: "secondary" })); },
    inline: ctx => { const r = pick(ctx); return Text(r ? say(r, langOf(ctx)).short : WORDS[langOf(ctx)].book); },
  },
};
