import { createClient } from "@supabase/supabase-js";
import { marked } from "marked";
import DOMPurify from "dompurify";
let T = [],
  N = [],
  U = Object.create(null),
  me = null,
  mode = null,
  staff = false,
  db;
const md = (x) =>
  DOMPurify.sanitize(marked.parse(x, { breaks: true }), {
    ALLOWED_TAGS: [
      "p",
      "ul",
      "ol",
      "li",
      "strong",
      "em",
      "blockquote",
      "pre",
      "code",
      "a",
      "br",
      "del",
      "h2",
      "h3",
      "hr",
    ],
    ALLOWED_ATTR: ["href"],
    ALLOW_DATA_ATTR: false,
    ALLOWED_URI_REGEXP: /^https?:\/\//i,
  });
DOMPurify.addHook("afterSanitizeAttributes", (el) => {
  if (el.tagName === "A")
    el.setAttribute("rel", "noopener noreferrer nofollow");
});
let C = [];
const $ = (i) => document.getElementById(i),
  E = (s) => String(s).replace(/[&<>"']/g, (c) => "&#" + c.charCodeAt() + ";");
const ic = (n) =>
  `<svg class="ic" aria-hidden="true"><use href="#i-${n}"/></svg>`;
const av = (u, s = 32) =>
  `<span class="av" style="--s:${s}px;background:${U[u].c}" title="${E(U[u].n)}">${iconContent(U[u].avatar, U[u].n)}</span>`;
const mins = (p) => (p.at ? (Date.now() - p.at) / 6e4 : p.m);
const ago = (m) =>
  m < 1
    ? "たった今"
    : m < 60
      ? Math.floor(m) + "分前"
      : m < 1440
        ? Math.floor(m / 60) + "時間前"
        : m < 43200
          ? Math.floor(m / 1440) + "日前"
          : Math.floor(m / 43200) + "か月前";
const last = (t) => mins(t.p[t.p.length - 1]),
  cat = (i) => C.find((c) => c.id === i),
  top_ = (i) => T.find((t) => t.id === i);
const catL = (i) =>
  `<a class="cat" href="#c-${i}"><span class="sq" style="background:${cat(i).c}"></span>${E(cat(i).n)}</a>`;
let tt;
const toast = (s) => {
  $("toast").textContent = s;
  $("toast").hidden = false;
  clearTimeout(tt);
  tt = setTimeout(() => ($("toast").hidden = true), 2800);
};
const chrome = (h) => {
  const un = N.filter((n) => n.un).length;
  $("acct").innerHTML = me
    ? `<button class="ib" id="bellB" aria-label="通知 未読${un}件">${ic("bell")}${un ? `<b>${un}</b>` : ""}</button><button class="ib" id="userB" aria-label="ユーザーメニュー">${av(me, 34)}</button>`
    : `<a class="btn p" href="#login">ログイン</a>`;
  const a = (k, l, x = "") =>
    `<a href="#${k}" class="${h === k ? "on" : ""}">${l}${x ? `<i>${x}</i>` : ""}</a>`;
  if ($("side"))
    $("side").innerHTML =
      a("latest", "すべてのトピック", T.length) +
      (me ? a("u-" + me, "自分の投稿") + a("bookmarks", "ブックマーク") : "") +
      C.map((c) =>
        a(
          "c-" + c.id,
          `<span class="sq" style="background:${c.c}"></span>${E(c.n)}`,
          T.filter((t) => t.cat === c.id).length,
        ),
      ).join("");
};
const rows = (l) =>
  l.length
    ? `<table class="tl"><thead><tr><th>トピック</th><th class="f">参加者</th><th class="n">返信</th><th class="n v">閲覧</th><th class="n">最終</th></tr></thead><tbody>${l
        .map(
          (t) =>
            `<tr><td><a class="ti ${me && !t.un && !t.isNew ? "read" : ""}" href="#t-${t.id}">${t.pin ? ic("pin") : ""}${t.lock ? ic("lock") : ""}${t.ok ? `<span class="ok">${ic("check")}</span>` : ""}${E(t.t)}</a>${me ? ` <small>${t.published ? "公開" : "会員限定"}</small>` : ""}${me && t.un ? `<span class="new" title="未読の返信">${t.un}</span>` : ""}${me && t.isNew ? '<span class="new">新着</span>' : ""}${t.pin ? `<p class="ex">${E(t.p[0].x.slice(0, 80))}</p>` : ""}<div class="meta">${catL(t.cat)}${t.g.map((g) => `<a href="#tag-${encodeURIComponent(g)}">#${E(g)}</a>`).join("")}</div></td><td class="f">${[
              ...new Set(t.p.map((p) => p.u)),
            ]
              .slice(0, 5)
              .map((u) => av(u, 28))
              .join(
                "",
              )}</td><td class="n">${t.p.length - 1}<span class="mob">件</span></td><td class="n v">${t.v.toLocaleString()}</td><td class="n">${ago(last(t)).replace("たった今", "今").replace("前", "")}</td></tr>`,
        )
        .join("")}</tbody></table>`
    : '<div class="empty"><p>ここに表示するトピックはありません。</p><a class="btn" href="#latest">最新の一覧へ</a></div>';
const sorted = () =>
  [...T].sort((a, b) => (b.pin || 0) - (a.pin || 0) || last(a) - last(b));
const bar = (h) =>
  `<div class="bar"><nav class="tabs scroll" aria-label="並び替え">${[
    ["latest", "最新"],
    ...(me
      ? [
          ["new", "新着"],
          ["unread", "未読"],
        ]
      : []),
    ["top", "人気"],
    ["categories", "カテゴリ"],
  ]
    .map(([k, l]) => `<a href="#${k}" class="${h === k ? "on" : ""}">${l}</a>`)
    .join(
      "",
    )}</nav>${me && C.some((c) => staff || !c.staff) ? `<button class="btn p" data-do="new">${ic("plus")}トピックを作成</button>` : ""}</div>`;

/* ---------- 画面 ---------- */
const V = {
  categories: () =>
    bar("categories") +
    (staff ? `<a class="btn" href="#manage">カテゴリ管理</a>` : "") +
    `<div class="cats" style="margin-top:16px">${C.map(
      (c) =>
        `<section><h2><a href="#c-${c.id}"><span class="sq" style="background:${c.c}"></span>${E(c.n)}</a></h2><p>${E(c.d)}</p><ul>${sorted()
          .filter((t) => t.cat === c.id)
          .slice(0, 3)
          .map((t) => `<li><a href="#t-${t.id}">${E(t.t)}</a></li>`)
          .join("")}</ul></section>`,
    ).join("")}</div>`,
};
const replyTarget = (t, p, i) => {
  if (i === 0) return "";
  const parent = p.to != null ? t.p[p.to - 1] : null;
  return parent
    ? `<button class="reply-ref" data-do="jump" data-i="${p.to - 1}">${ic("reply")}<span><b>${E(U[parent.u].n)} さんへの返信</b><small>#${p.to} ・ ${E(parent.x.replace(/\s+/g, " ").trim().slice(0, 100))}${parent.x.length > 100 ? "…" : ""}</small></span></button>`
    : `<div class="reply-ref thread-ref">${ic("reply")}<span>スレッド全体への返信</span></div>`;
};
const post = (
  t,
  p,
  i,
) => `<article class="post" id="p${i + 1}"><a href="#u-${p.u}" aria-label="${E(U[p.u].n)}">${av(p.u, innerWidth < 560 ? 36 : 48)}</a><div><div class="who"><a href="#u-${p.u}">${E(U[p.u].n)}</a>${U[p.u].r ? `<span class="role">${U[p.u].r}</span>` : ""}<time>${p.ed ? "編集済み・" : ""}${ago(mins(p))}</time></div>${replyTarget(t, p, i)}${p.best ? `<span class="best">${ic("check")}解決策</span>` : ""}<div class="md">${md(p.x)}</div>
 <div class="act">${i && !t.lock && (staff || me === t.p[0].u) ? `<button data-do="solve" data-i="${i}">${p.best ? "解決を解除" : "解決策にする"}</button>` : ""}<button data-do="like" data-i="${i}" aria-pressed="${!!p.liked}" aria-label="いいね">${p.l || ""}${ic("heart")}</button><button data-do="mark" data-i="${i}" aria-pressed="${!!p.mk}" aria-label="ブックマーク">${ic("mark")}</button><button data-do="link" aria-label="リンクをコピー">${ic("link")}</button>${me === p.u && !t.lock ? `<button data-do="edit" data-i="${i}" aria-label="${i === 0 ? "スレッドを編集" : "返信を編集"}" class="edit-action">${ic("pen")}${i === 0 ? "スレッドを編集" : "返信を編集"}</button>` : ""}${t.lock ? "" : `<button data-do="reply" data-i="${i}">${ic("reply")}この投稿に返信</button>`}</div></div></article>`;
const topic = (
  t,
) => `<div class="topic"><div><div class="topic-heading"><h1>${E(t.t)}</h1>${me === t.p[0].u && !t.lock ? `<button class="btn" data-do="edit" data-i="0">${ic("pen")}スレッドを編集</button>` : ""}</div><div class="meta" style="margin-bottom:18px">${catL(t.cat)}${t.g.map((g) => `<a href="#tag-${encodeURIComponent(g)}">#${E(g)}</a>`).join("")}<span>${t.published ? "全体公開" : "会員限定"} ・ 閲覧 ${t.v.toLocaleString()}</span></div>${t.p.map((p, i) => post(t, p, i)).join("")}
 ${staff ? `<div class="foot"><button class="btn" data-do="visibility">${t.published ? "会員限定に戻す" : "全体に公開する"}</button><button class="btn" data-do="pin">${t.pin ? "固定解除" : "固定"}</button><button class="btn" data-do="lock">${t.lock ? "再開" : "締め切る"}</button><button class="btn" data-do="delete">削除</button></div>` : ""}<div class="foot">${t.lock ? `<p class="lock">${ic("lock")}このトピックは返信を締め切りました。</p>` : `<button class="btn p" data-do="reply">${ic("reply")}スレッド全体に返信</button>`}<a class="btn" href="#latest">一覧に戻る</a></div>
 <h2 class="sec">ほかのトピック</h2>${rows(
   sorted()
     .filter((x) => x !== t && !x.pin)
     .slice(0, 3),
 )}</div>
 <div><div class="time"><button data-do="jump" data-i="0">${ago(mins(t.p[0]))}</button><div class="track" id="track"><div id="knob"></div></div><button data-do="jump" data-i="${t.p.length - 1}">${ago(last(t))}</button></div></div></div>`;

const cur = () => {
  const m = location.hash.match(/^#t-(\d+)$/);
  return m && top_(+m[1]);
};
const render = (keep) => {
  if (!ready) return;
  const h = route() || "latest",
    t = cur();

  if (me && t && !keep) {
    t.un = 0;
    t.isNew = false;
    t.v++;
    N.filter((n) => n.t === t.id).forEach((n) => (n.un = false));
    rpc("view", { topic: t.id, post: t.p.at(-1).id }).catch(report);
  }
  $("pop").hidden = true;
  chrome(h);
  let o, m;
  if (
    !me &&
    ["login", "profile", "password", "manage", "bookmarks"].includes(h)
  )
    return login();
  if (me && h === "password") return passwordPage();
  if (!me && !C.length)
    o = `<div class="empty"><h1>公開トピックはまだありません</h1><a class="btn p" href="#login">メンバー専用ログイン</a></div>`;
  else if (!me && h.startsWith("t-") && !t)
    o = `<div class="empty">このトピックは表示できません。<a class="btn" href="#login">ログイン</a></div>`;
  else if (h === "profile") o = profileSettings();
  else if (staff && (h === "manage" || h.startsWith("manage-")))
    o = management();
  else if (
    !C.length &&
    ["latest", "categories", "new", "top", "unread"].includes(h)
  )
    o = `<div class="empty"><h1>まだカテゴリがありません</h1>${staff ? '<a class="btn p" href="#manage">最初のカテゴリを作成</a>' : "<p>管理者がカテゴリを作成すると、ここに表示されます。</p>"}</div>`;
  else if (t) o = topic(t);
  else if (Object.hasOwn(V, h)) o = V[h]();
  else if ((m = h.match(/^c-(.+)/))) {
    const c = cat(m[1]);
    o = c
      ? `<div class="hero"><h1>${E(c.n)}</h1><p>${E(c.d)}</p></div>${bar(h)}${rows(sorted().filter((t) => t.cat === c.id))}`
      : rows([]);
  } else if ((m = h.match(/^tag-(.+)/)))
    o = `<h1>#${E(m[1])}</h1>${bar(h)}${rows(sorted().filter((t) => t.g.includes(m[1])))}`;
  else if (me && (m = h.match(/^u-(.+)/)) && U[m[1]]) {
    const u = m[1],
      ps = T.flatMap((t) => t.p.filter((p) => p.u === u));
    o = `<div class="prof">${av(u, 84)}<div><h1>${E(U[u].n)}</h1><p>@${E(u)}</p><p>${E(U[u].b)}</p>${u === me ? `<a class="btn" href="#profile">プロフィールを編集</a>` : ""}</div></div><div class="nums"><span><b>${T.filter((t) => t.p[0].u === u).length}</b>トピック</span><span><b>${ps.length}</b>投稿</span><span><b>${ps.reduce((a, p) => a + p.l, 0)}</b>もらったいいね</span></div><h2 class="sec">参加しているトピック</h2>${rows(sorted().filter((t) => t.p.some((p) => p.u === u)))}`;
  } else if (h === "bookmarks")
    o = `<h1>ブックマーク</h1>${rows(sorted().filter((t) => t.p.some((p) => p.mk)))}`;
  else {
    const l =
      {
        __proto__: null,
        new: T.filter((t) => t.isNew),
        unread: T.filter((t) => t.un),
        top: [...T].sort((a, b) => b.v - a.v),
      }[h] || sorted();
    o = bar(h) + rows(l);
  }
  $("main").innerHTML = o;
  if (!me) {
    $("main")
      .querySelectorAll('[data-do="like"],[data-do="mark"],[data-do="reply"]')
      .forEach((b) => b.remove());
    $("main")
      .querySelectorAll('a[href^="#u-"]')
      .forEach((a) => a.removeAttribute("href"));
    $("main").insertAdjacentHTML(
      "afterbegin",
      '<p class="audience">公開トピックを閲覧中です。投稿・返信には <a href="#login">ログイン</a> が必要です。</p>',
    );
  }
  if (!keep) scrollTo(0, 0);
  line();
};
const line = () => {
  const t = cur(),
    k = $("knob");
  if (!t || !k) return;
  const a = [...document.querySelectorAll(".post")],
    end = scrollY + innerHeight >= document.documentElement.scrollHeight - 4;
  let n = end
    ? a.length
    : Math.max(
        1,
        a.filter((p) => p.getBoundingClientRect().top < innerHeight * 0.45)
          .length,
      );
  const r = a.length > 1 ? (n - 1) / (a.length - 1) : 0;
  k.style.top = `calc((100% - 48px)*${r})`;
  k.innerHTML = `<b>${n} / ${a.length}</b><br>${ago(mins(t.p[n - 1]))}`;
};
addEventListener("scroll", line, { passive: true });
const need = () =>
  me ||
  ((location.hash = "login"), toast("続けるにはログインしてください"), false);
/* ---------- 投稿エディタ ---------- */
const fillCats = () =>
  ($("cCat").innerHTML =
    '<option value="">カテゴリを選択</option>' +
    C.filter((c) => !c.staff || staff)
      .map((c) => `<option value="${c.id}">${E(c.n)}</option>`)
      .join(""));
$("tools").innerHTML = [
  ["b", "<b>B</b>", "太字"],
  ["c", "&lt;/&gt;", "コード"],
  ["q", "引用", "引用"],
  ["l", "リスト", "リスト"],
  ["k", "リンク", "リンク"],
]
  .map(
    ([k, l, a]) =>
      `<button type="button" data-md="${k}" aria-label="${a}">${l}</button>`,
  )
  .join("");
const dirty = () =>
  mode &&
  ($("cBody").value !== (mode.x0 || "") ||
    (mode.k === "new" && $("cTitle").value) ||
    (mode.title0 !== undefined && $("cTitle").value !== mode.title0));
const prev = () =>
  ($("prev").innerHTML =
    md($("cBody").value) ||
    '<p style="color:var(--sub)">ここにプレビューが表示されます</p>');
const paintC = () => {
  const t = top_(mode.t);
  $("comp").hidden = false;
  $("cf").hidden = mode.k !== "new" && mode.title0 === undefined;
  $("cf").classList.toggle("edit-title", mode.title0 !== undefined);
  $("cCat").hidden = $("cTags").hidden = mode.k !== "new";
  $("cHead").textContent =
    mode.k === "new"
      ? "新しいトピック"
      : mode.k === "edit"
        ? mode.title0 !== undefined
          ? "スレッドを編集"
          : "返信を編集"
        : mode.i != null
          ? `${U[t.p[mode.i].u].n} さんの投稿 #${mode.i + 1} に返信`
          : `「${t.t}」スレッド全体に返信`;
  $("sendB").textContent =
    mode.k === "new"
      ? "トピックを投稿"
      : mode.k === "edit"
        ? "変更を保存"
        : "返信を投稿";
  $("cErr").textContent = "";
  $("forum").classList.add("composing");
  prev();
};
const openC = (m) => {
  if (!need()) return;
  if (dirty()) {
    $("comp").classList.remove("min");
    return toast("書きかけの投稿があります");
  }
  mode = m;
  if (m.i != null) m.pid = top_(m.t).p[m.i].id;
  m.published = m.k === "new" || top_(m.t).published;
  $("scope").innerHTML =
    m.k === "new"
      ? `<label><input type="checkbox" id="publish" checked> 全体公開（本文・表示名・返信を誰でも閲覧可能）</label>`
      : m.published
        ? "全体公開 ・ 本文と表示名は誰でも閲覧できます"
        : "会員限定";
  $("comp").className = "";
  $("cTitle").value = m.title0 ?? "";
  $("cTags").value = "";
  $("cBody").value = m.x0 || "";
  $("cCat").value = (location.hash.match(/^#c-([a-z0-9-]+)$/) || [])[1] || "";
  paintC();
  $(m.k === "new" || m.title0 !== undefined ? "cTitle" : "cBody").focus();
};
const closeC = () => {
  mode = null;
  $("comp").hidden = true;
  $("cTitle").value = $("cBody").value = $("cTags").value = "";
  $("forum").classList.remove("composing");
};
const send = async () => {
  if (!mode || $("sendB").disabled) return;
  const x = $("cBody").value.trim(),
    ti = $("cTitle").value.trim(),
    c = $("cCat").value,
    er = (s) => ($("cErr").textContent = s);
  if ((mode.k === "new" || mode.title0 !== undefined) && ti.length < 5)
    return (er("タイトルは5文字以上で入力してください"), $("cTitle").focus());
  if (mode.k === "new" && !c)
    return (er("カテゴリを選んでください"), $("cCat").focus());
  if (x.length < 5)
    return (er("本文は5文字以上で入力してください"), $("cBody").focus());
  const M = mode;
  let id = M.t;

  const tags = [
    ...new Set(
      $("cTags")
        .value.split(/[\s,、]+/)
        .map((g) => g.replace(/^#/, ""))
        .filter(Boolean),
    ),
  ];
  if (tags.length > 5 || tags.join().length > 150)
    return er("タグは5個、合計150文字以内です");
  $("sendB").disabled = true;
  try {
    id = await rpc(M.k === "re" ? "reply" : M.k, {
      topic: id,
      post: M.pid ?? null,
      original_title: M.title0,
      body: x,
      published: M.k === "new" ? $("publish").checked : M.published,
      title: ti,
      category: c,
      tags,
      original: M.x0,
    });
    closeC();
    history.replaceState(null, "", "#t-" + id);
    try {
      await load(false);
    } catch (e) {
      report(e);
      return toast("投稿は保存済みです。再読み込みしてください。");
    }
    if (M.k === "re")
      setTimeout(
        () =>
          document
            .querySelector(".post:last-of-type")
            ?.scrollIntoView({ block: "center" }),
        60,
      );
    if (M.k === "edit")
      document
        .querySelectorAll(".post")
        [M.i]?.scrollIntoView({ block: "center" });
    toast(M.k === "edit" ? "変更を保存しました" : "投稿しました");
  } catch (e) {
    if (mode) er(errorText(e));
    report(e);
  } finally {
    $("sendB").disabled = false;
  }
};
$("sendB").onclick = send;
$("cBody").oninput = prev;
$("comp").onkeydown = (e) => {
  if (e.key === "Enter" && (e.ctrlKey || e.metaKey) && !e.isComposing) send();
};
$("minB").onclick = () => {
  $("comp").classList.toggle("min");
};
$("pvB").onclick = () => {
  $("pvB").textContent = $("comp").classList.toggle("pv")
    ? "編集に戻る"
    : "プレビュー";
};
$("cloB").onclick = () => (dirty() ? $("dlg").showModal() : closeC());
$("keepB").onclick = () => $("dlg").close();
$("dropB").onclick = () => {
  $("dlg").close();
  closeC();
};
$("tools").onclick = (e) => {
  const b = e.target.closest("[data-md]");
  if (!b) return;
  const a = $("cBody"),
    s = a.selectionStart,
    z = a.selectionEnd,
    q = a.value.slice(s, z),
    pre = (p) =>
      (s && a.value[s - 1] !== "\n" ? "\n\n" : "") +
      (q || "テキスト")
        .split("\n")
        .map((l) => p + l)
        .join("\n");
  a.setRangeText(
    {
      b: `**${q || "太字"}**`,
      c: /\n/.test(q) ? "```\n" + q + "\n```" : "`" + (q || "コード") + "`",
      q: pre("> "),
      l: pre("- "),
      k: `[${q || "リンク"}](https://example.com)`,
    }[b.dataset.md],
    s,
    z,
    "end",
  );
  a.focus();
  prev();
};

/* ---------- ヘッダーのパネル ---------- */
let popK = "";
const pop = (k, h) => {
  const p = $("pop");
  if (!p.hidden && popK === k) {
    p.hidden = true;
    return;
  }
  popK = k;
  p.innerHTML = h;
  p.hidden = false;
};
const find = () => {
  const q = $("q").value.trim().toLowerCase(),
    r = q
      ? T.filter((t) =>
          (t.t + t.g.join() + t.p.map((p) => p.x).join())
            .toLowerCase()
            .includes(q),
        )
      : [];
  document.querySelectorAll("#pop>a,#pop>p").forEach((n) => n.remove());
  $("pop").insertAdjacentHTML(
    "beforeend",
    r
      .map(
        (t) =>
          `<a href="#t-${t.id}"><span>${E(t.t)}<small>${E(cat(t.cat).n)}・返信${t.p.length - 1}件</small></span></a>`,
      )
      .join("") ||
      `<p>${q ? "一致するトピックはありません。" : "タイトル、本文、タグから探せます。"}</p>`,
  );
};
$("searchB").onclick = () => {
  pop(
    "s",
    '<input class="in" id="q" type="search" placeholder="検索" aria-label="検索">',
  );
  if (!$("pop").hidden) {
    find();
    $("q").oninput = find;
    $("q").focus();
  }
};

/* ---------- クリックとフォーム ---------- */
document.addEventListener("click", async (e) => {
  if (e.target.closest("#bellB"))
    return pop(
      "n",
      N.length
        ? N.map(
            (n) =>
              `<a href="#t-${n.t}" class="${n.un ? "un" : ""}">${av(n.u, 36)}<span><b>${E(U[n.u].n)}</b>さんが${n.x}<small>${E(top_(n.t).t)}・${ago(n.m)}</small></span></a>`,
          ).join("") +
            '<button data-do="readall">全トピックを既読にする</button>'
        : "<p>返信の通知はありません。</p>",
    );
  if (e.target.closest("#userB"))
    return pop(
      "u",
      `<a href="#u-${me}">${av(me, 36)}<span><b>${E(U[me].n)}</b><small>@${E(me)}</small></span></a><a href="#profile">プロフィールを編集</a><a href="#password">パスワード設定・変更</a>${staff ? `<a href="#manage">カテゴリ管理</a>` : ""}<a href="#bookmarks">${ic("mark")}ブックマーク</a><button data-do="refresh">最新の投稿を取得</button><button data-do="out">${ic("x")}ログアウト</button>`,
    );
  if (!e.target.closest("#pop,#searchB")) $("pop").hidden = true;
  const a = e.target.closest('a[href^="#"]');
  if (a) {
    $("pop").hidden = true;
    if (a.getAttribute("href") === location.hash) {
      e.preventDefault();
      render();
    }
  }
  if (e.target.closest("#track")) {
    const r = $("track").getBoundingClientRect(),
      p = document.querySelectorAll(".post");
    p[
      Math.max(
        0,
        Math.min(
          p.length - 1,
          Math.round(((e.clientY - r.top) / r.height) * (p.length - 1)),
        ),
      )
    ].scrollIntoView();
    return;
  }
  const b = e.target.closest("[data-do]");
  if (!b) return;
  const t = cur(),
    i = b.dataset.i == null ? null : +b.dataset.i,
    p = t && i != null && t.p[i];

  const act = b.dataset.do;
  if (
    act === "visibility" &&
    !confirm(
      t.published
        ? "会員限定に戻しますか？ 取得済みの内容は回収できません。"
        : "本文、すべての返信、表示名、公開設定済みのアイコン、タグ、カテゴリ名と説明をインターネットに公開します。投稿者の了承と内容を確認しましたか？",
    )
  )
    return;
  if (
    [
      "visibility",
      "pin",
      "lock",
      "delete",
      "like",
      "mark",
      "solve",
      "readall",
    ].includes(act)
  ) {
    if (act === "like" && p.u === me)
      return toast("自分の投稿にはいいねできません");
    if (
      act === "delete" &&
      !confirm("このトピックと返信をすべて削除します。元に戻せません。")
    )
      return;
    b.disabled = true;
    try {
      await rpc(act, {
        topic: t?.id,
        published: !t?.published,
        last: t?.p.at(-1).id,
        post: p?.id,
        enabled: act === "like" ? !p?.liked : !p?.mk,
        upto: T.reduce((n, r) => Math.max(n, r.p.at(-1).id), 0),
      });
      if (act === "delete") {
        closeC();
        history.replaceState(null, "", "#latest");
      }
      await load(true);
    } catch (e) {
      report(e);
    } finally {
      b.disabled = false;
    }
    return;
  }
  ({
    new: () => openC({ k: "new" }),
    reply: () => openC({ k: "re", t: t.id, i: i ?? null }),
    edit: () =>
      openC({
        k: "edit",
        t: t.id,
        i,
        x0: p.x,
        title0: i === 0 ? t.t : undefined,
      }),
    link: () =>
      navigator.clipboard.writeText(location.href).then(
        () => toast("リンクをコピーしました"),
        () => toast("コピーできませんでした"),
      ),
    jump: () => {
      const target = document.querySelectorAll(".post")[i];
      if (!target) return;
      target.scrollIntoView({
        block: "center",
        behavior: matchMedia("(prefers-reduced-motion: reduce)").matches
          ? "instant"
          : "smooth",
      });
      target.classList.remove("reply-highlight");
      void target.offsetWidth;
      target.classList.add("reply-highlight");
    },

    refresh: () => load(true).catch(report),
    out: logout,
  })[act]?.();
});
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape") $("pop").hidden = true;
});
addEventListener("hashchange", () => render());
const route = () => {
  try {
    return decodeURIComponent(location.hash.slice(1));
  } catch {
    return "latest";
  }
};
const errorText = (e) =>
  ({
    locked: "このトピックは締め切られました。",
    conflict:
      "別の画面で更新されています。本文を控えて再読み込みしてください。",
    migration: "更新用SQL（003）を実行してください。",
    edit_migration: "更新用SQL（004）を実行してください。",
    missing_category: "カテゴリが変更されました。再読み込みしてください。",
    members_only: "参加登録が確認できません。管理者にお問い合わせください。",
  })[e.message] || "処理できませんでした。通信状況と入力内容をご確認ください。";
const report = (e) => {
  if (e.code === "42501" || e.code === "PGRST301") {
    clearBoard();
    login(errorText(e));
  } else toast(errorText(e));
};
async function rpc(op, arg = {}) {
  const { data, error } = await db.rpc("nao_forum", { op, arg });
  if (error) throw error;
  return data;
}
$("cf").insertAdjacentHTML(
  "beforebegin",
  '<div id="scope" class="audience"></div>',
);
let seq = 0,
  ready = false;
async function load(keep = false, guest = false) {
  const ticket = ++seq;
  let d;
  if (guest) {
    const result = await db.rpc("nao_forum_public");
    if (result.error) throw result.error;
    d = result.data;
  } else d = await rpc("load");
  if (seq !== ticket) return;
  if (d.version !== 3 || !Array.isArray(d.categories)) throw Error("migration");
  if (d.me && !d.topic_edit) throw Error("edit_migration");
  ready = true;
  C = d.categories;
  me = d.me;
  staff = d.staff;
  U = Object.assign(Object.create(null), d.users);
  if (me) U[me].shareAvatar = d.share_avatar;
  for (const [key, u] of Object.entries(U))
    u.c = ["#875050", "#45716e", "#705b86", "#826630", "#416781"][
      key.charCodeAt(0) % 5
    ];
  T = d.topics;
  N = [];
  const topics = new Map(
    T.map((t) => {
      t.p = [];
      return [t.id, t];
    }),
  );
  const idx = new Map();
  for (const p of d.posts) {
    const t = topics.get(p.topic);
    p.to = idx.get(p.parent);
    idx.set(p.id, t.p.push(p));
    if (p.best) t.ok = true;
    if (p.u !== me && t.p.length > 1 && t.p[(p.to || 1) - 1].u === me)
      N.push({
        u: p.u,
        t: t.id,
        x: "返信しました",
        m: mins(p),
        un: p.id > t.seen,
      });
  }
  N.reverse();
  for (const t of T) {
    t.isNew = !t.seen;
    t.un = t.seen ? t.p.filter((p) => p.id > t.seen && p.u !== me).length : 0;
  }
  const selected = $("cCat").value;
  fillCats();
  if (C.some((c) => c.id === selected)) $("cCat").value = selected;
  $("searchB").hidden = false;
  render(keep);
}
function clearBoard() {
  ready = false;
  C = [];
  $("cCat").replaceChildren();
  seq++;
  me = null;
  T = [];
  U = Object.create(null);
  N = [];
  staff = false;
  closeC();
  for (const id of ["acct", "side", "pop", "main", "prev", "cHead"])
    $(id).replaceChildren();
  $("pop").hidden = $("searchB").hidden = true;
  $("dlg").close();
}
async function logout() {
  if (dirty() && !confirm("書きかけの投稿を破棄してログアウトしますか？"))
    return;
  clearBoard();
  history.replaceState(null, "", "#latest");
  const { error } = await db.auth.signOut({ scope: "local" });
  if (error) {
    localStorage.removeItem("nao-forum-session");
    location.reload();
    return;
  }
  location.reload();
}
function login(message = "") {
  $("main").innerHTML = `<div class="auth"><form id="loginForm">
 <div><h1>ログイン</h1><p>投稿は招待メンバー限定です。</p></div>
 <label><b>メールアドレス</b><input class="in" type="email" name="email" required autocomplete="email"></label>
 <label><b>ログイン方法</b><select class="in" name="method"><option value="password">パスワード</option><option value="invite">初回の招待コード</option><option value="email">メールで届く確認コード</option></select></label>
 <button class="btn" id="requestCode" type="button" hidden>確認コードを送る</button>
 <label><b id="credential">パスワード</b><input class="in" required type="password" name="secret" autocomplete="current-password"></label>
 <p role="status" id="feedback"></p>
 <button class="btn p">ログイン</button></form>
 <div class="alt"><h2>初めての方へ</h2><p>「初回の招待コード」を選び、メールのコードでログインしてパスワードを設定してください。</p><p>設定前の方や忘れた方は「メールで届く確認コード」からログインできます。</p><p><a href="#latest" id="backPublic">公開一覧へ戻る</a></p></div></div>`;
  $("backPublic").onclick = async (e) => {
    if (!ready) {
      e.preventDefault();
      history.replaceState(null, "", "#latest");
      await load(false, true).catch(report);
    }
  };
  const form = $("loginForm"),
    { email, method, secret } = form.elements;
  const say = (x) => ($("feedback").textContent = x);
  say(message);
  method.onchange = () => {
    secret.value = "";
    say("");
    $("requestCode").hidden = method.value !== "email";
    $("credential").textContent = ["パスワード", "招待コード", "確認コード"][
      method.selectedIndex
    ];
    secret.type = method.value === "password" ? "password" : "text";
    secret.autocomplete =
      method.value === "password" ? "current-password" : "one-time-code";
  };
  $("requestCode").onclick = async () => {
    if (!email.reportValidity()) return;
    $("requestCode").disabled = true;
    const { error } = await db.auth.signInWithOtp({
      email: email.value.trim(),
      options: { shouldCreateUser: false },
    });
    say(
      error
        ? "送信できませんでした。登録先と送信間隔をご確認ください。"
        : "メールの確認コードを入力してください。",
    );
    $("requestCode").disabled = false;
  };
  form.onsubmit = async (e) => {
    e.preventDefault();
    const button = form.querySelector(".btn.p");
    button.disabled = true;
    const addr = email.value.trim();
    try {
      const { error } =
        method.value === "password"
          ? await db.auth.signInWithPassword({
              email: addr,
              password: secret.value,
            })
          : await db.auth.verifyOtp({
              email: addr,
              token: secret.value.trim(),
              type: method.value,
            });
      if (error)
        return say(
          "ログインできませんでした。メールアドレスとパスワード、またはコードの期限をご確認ください。",
        );
      history.replaceState(
        null,
        "",
        method.value === "password" ? "#latest" : "#password",
      );
      await load();
    } catch (e) {
      say(errorText(e));
      report(e);
    } finally {
      button.disabled = false;
    }
  };
}
async function boot() {
  const url = import.meta.env.PUBLIC_SUPABASE_URL,
    key = import.meta.env.PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (
    !url ||
    !key ||
    key.endsWith("REPLACE_ME") ||
    !key.startsWith("sb_publishable_")
  ) {
    $("main").innerHTML =
      '<div class="empty">フォーラムの接続設定が必要です。README の環境変数をご確認ください。</div>';
    return;
  }
  db = createClient(url, key, {
    auth: { detectSessionInUrl: false, storageKey: "nao-forum-session" },
  });
  db.auth.onAuthStateChange((event, session) => {
    if (
      event === "SIGNED_OUT" ||
      (event === "SIGNED_IN" && me && session?.user.id !== currentId)
    ) {
      clearBoard();
      if (event === "SIGNED_OUT")
        setTimeout(() => load(false, true).catch(report), 0);
      else location.reload();
    }
    currentId = session?.user.id;
  });
  const { data } = await db.auth.getSession();
  if (data.session) await load();
  else await load(false, true);
}
let currentId;
boot().catch((e) => {
  clearBoard();
  login(errorText(e));
});
window.addEventListener("pageshow", (e) => {
  if (e.persisted) location.reload();
});

function iconContent(value, name) {
  return value?.startsWith("data:image/webp;base64,")
    ? `<img src="${E(value)}" alt="" width="128" height="128">`
    : E(value || Array.from(name)[0] || "？");
}
function management() {
  if (!staff) return bar("categories");
  const c = C.find((x) => "manage-" + x.id === route());
  return `<div class="settings"><a href="#categories">← カテゴリ一覧</a><h1>カテゴリ管理</h1>
 <div class="choices">${C.map((x) => `<a class="btn" href="#manage-${x.id}"><span class="sq" style="background:${x.c}"></span>${E(x.n)}</a>`).join("")}${c ? '<a class="btn" href="#manage">＋ 新規</a>' : ""}</div>
 <form id="categoryForm" data-id="${c?.id || ""}">
 <h2>${c ? "カテゴリを編集" : "新しいカテゴリ"}</h2>
 <label>カテゴリ名<input class="in" name="title" required maxlength="40" placeholder="例　雑談" value="${E(c?.n || "")}"></label>
 <label>説明<textarea class="in" name="description" rows="3" maxlength="200">${E(c?.d || "")}</textarea></label>
 <label class="choices"><input type="color" name="color" value="${c?.c || "#bca54f"}">カテゴリの色</label>
 <label><input type="checkbox" name="restricted" ${c?.staff ? "checked" : ""}> トピックの作成を管理者に限定する</label>
 <small>メンバー全員が閲覧・返信できます。</small>
 <div class="choices"><button class="btn p">${c ? "変更を保存" : "カテゴリを作成"}</button>${c && !T.some((t) => t.cat === c.id) ? '<button class="btn" value="remove">空のカテゴリを削除</button>' : ""}</div>
 <p role="alert"></p></form></div>`;
}
function profileSettings() {
  const u = U[me];
  return `<div class="settings"><a href="#u-${me}">← 自分のプロフィール</a><h1>プロフィールを編集</h1>
 <form id="profileForm">
 <div class="choices"><span id="face" class="av" style="--s:88px;background:${u.c}">${iconContent(u.avatar, u.n)}</span><b>@${me}</b></div>
 <div class="choices">${["", "🌙", "🌸", "🐈", "📚", "☕", "🌲", "🦊", "🐧"].map((v) => `<button type="button" class="btn" data-face="${v}" aria-pressed="${v === u.avatar}">${v || "頭文字"}</button>`).join("")}</div>
 <label>写真を選択<input type="file" accept="image/jpeg,image/png,image/webp" id="picture"></label>
 <small>JPEG・PNG・WebP、5 MBまで。中央を正方形に切り抜き、128pxに縮小します。</small>
 <input type="hidden" name="avatar" value="${E(u.avatar)}">
 <label>表示名<input class="in" name="display" maxlength="32" required value="${E(u.n)}"></label>
 <label>自己紹介（200文字まで）<textarea class="in" rows="4" maxlength="200" name="bio">${E(u.b)}</textarea></label>
 <div>
 ${
   typeof u.shareAvatar === "boolean"
     ? `<label><input type="checkbox" name="shareAvatar" ${u.shareAvatar ? "checked" : ""}> 公開トピックでアイコンを会員以外にも表示する</label>
 <p><small>過去の公開投稿・返信にも反映されます。オフのときは表示名の頭文字が表示されます。</small></p>`
     : "<small>アイコンの公開設定には更新用SQL（005）が必要です。</small>"
 }
 <p><small>公開投稿の表示名は誰でも閲覧できます。自己紹介は会員限定です。</small></p></div>
 <div class="choices"><button class="btn p">変更を保存</button><a class="btn" href="#u-${me}">キャンセル</a></div><p role="alert"></p></form></div>`;
}
function previewFace(f, value) {
  if (f.elements.avatar.value !== value && f.elements.shareAvatar)
    f.elements.shareAvatar.checked = false;
  f.elements.avatar.value = value;
  f.querySelector("#face").innerHTML = iconContent(
    value,
    f.elements.display.value,
  );
  for (const b of f.querySelectorAll("[data-face]"))
    b.setAttribute("aria-pressed", String(b.dataset.face === value));
}
document.addEventListener("click", (e) => {
  const b = e.target.closest("[data-face]");
  if (b) {
    b.form.querySelector("#picture").value = "";
    b.form.querySelector("[role=alert]").textContent = "";
    previewFace(b.form, b.dataset.face);
  }
});
document.addEventListener("input", (e) => {
  if (e.target.name === "display" && e.target.form?.id === "profileForm")
    previewFace(e.target.form, e.target.form.elements.avatar.value);
});
document.addEventListener("change", async (e) => {
  if (e.target.id !== "picture") return;
  const f = e.target.form,
    file = e.target.files[0];
  if (!file) return;
  const msg = f.querySelector("[role=alert]");
  msg.textContent = "";
  f.inert = true;
  try {
    if (
      !["image/jpeg", "image/png", "image/webp"].includes(file.type) ||
      file.size > 5 * 1024 * 1024
    )
      throw Error();
    const img = await createImageBitmap(file);
    const size = Math.min(img.width, img.height);
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = 128;
    canvas
      .getContext("2d")
      .drawImage(
        img,
        (img.width - size) / 2,
        (img.height - size) / 2,
        size,
        size,
        0,
        0,
        128,
        128,
      );
    img.close();
    const value = canvas.toDataURL("image/webp", 0.82);
    if (!value.startsWith("data:image/webp;") || value.length > 44000)
      throw Error();
    previewFace(f, value);
  } catch {
    msg.textContent =
      "画像を読み込めません。形式とサイズを確認し、別の写真を選んでください。";
    e.target.value = "";
  } finally {
    f.inert = false;
  }
});
document.addEventListener("submit", async (e) => {
  const f = e.target;
  if (!["profileForm", "categoryForm"].includes(f.id)) return;
  e.preventDefault();
  const profile = f.id === "profileForm",
    remove = e.submitter?.value === "remove";
  const v = Object.fromEntries(new FormData(f)),
    id = f.dataset.id || null;
  const name = (profile ? v.display : v.title).trim();
  const msg = f.querySelector("[role=alert]");
  if (!name) return (msg.textContent = "名前を入力してください。");
  if (remove && !confirm("この空のカテゴリを削除しますか？")) return;
  f.inert = true;
  try {
    await rpc(
      profile ? "profile" : remove ? "remove_category" : "category",
      profile
        ? {
            name,
            bio: v.bio,
            avatar: v.avatar,
            share_avatar: v.shareAvatar === "on",
          }
        : {
            id,
            name,
            color: v.color,
            description: v.description,
            restricted: !!v.restricted,
          },
    );
    if (!f.isConnected) return;
    history.replaceState(null, "", profile ? "#u-" + me : "#categories");
    try {
      await load();
      toast(remove ? "削除しました" : "保存しました");
    } catch {
      location.reload();
    }
  } catch (err) {
    msg.textContent =
      err.code === "23505"
        ? "この名前は使用されています。"
        : err.code === "23503"
          ? "投稿があるカテゴリは削除できません。"
          : errorText(err);
    if (err.code === "42501") report(err);
  } finally {
    f.inert = false;
  }
});

function passwordPage() {
  $("main").innerHTML = `<div class="settings"><h1>パスワード設定・変更</h1>
 <form id="passwordForm"><p>次回からメールアドレスとパスワードでログインできます。</p>
 <label>新しいパスワード（12文字以上）<input type="password" required minlength="12" class="in" name="pass" autocomplete="new-password"></label>
 <label>もう一度入力<input type="password" class="in" required name="repeat" autocomplete="new-password"></label>
 <div class="choices"><button class="btn p">保存する</button><a class="btn" href="#latest">一覧へ戻る</a></div><p role="alert"></p></form></div>`;
  const form = $("passwordForm"),
    msg = form.querySelector("[role=alert]");
  form.onsubmit = async (e) => {
    e.preventDefault();
    const password = form.elements.pass.value;
    if (password !== form.elements.repeat.value)
      return (msg.textContent = "パスワードが一致しません。");
    form.inert = true;
    try {
      const { error } = await db.auth.updateUser({ password });
      if (error) {
        msg.textContent =
          error.code === "same_password"
            ? "現在と違うパスワードにしてください。"
            : error.code === "weak_password"
              ? "より長く推測しにくいパスワードを指定してください。"
              : "保存できませんでした。確認コードで再ログインし、認証設定をご確認ください。";
        return;
      }
      form.reset();
      if (form.isConnected) {
        location.hash = "latest";
        toast("パスワードを保存しました");
      }
    } catch {
      msg.textContent = "接続を確認して再試行してください。";
    } finally {
      form.inert = false;
    }
  };
}
