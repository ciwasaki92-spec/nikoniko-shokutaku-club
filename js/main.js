/* ==========================================================================
   にこにこ食卓クラブ LP  スクリプト

   【目次】
   1. 要素の取得
   2. 希望日程の自動生成          ← 日程を変えたいときはここ（buildDates）
   3. モーダルの開閉
   4. 連絡方法（メール／電話）の切り替え
   5. フォームの入力チェック
   6. 送信処理                    ← 実際のサーバー送信をつなぐ場合はここ
   7. 追従CTA（スマホ下部ボタン）の表示切り替え
   ========================================================================== */
(function () {
  'use strict';   // 書き間違いをエラーとして検出しやすくする

  /* ------------------------------------------------------------------
     1. 要素の取得
     ------------------------------------------------------------------ */
  var modal   = document.getElementById('modal');        // モーダル全体（暗幕）
  var box     = document.getElementById('modal-box');    // モーダルの白いカード部分
  var form    = document.getElementById('form');         // 予約フォーム
  var dateSel = document.getElementById('date');         // 希望日程のセレクトボックス
  var contact = document.getElementById('contact');      // 連絡先の入力欄（メール／電話で型が切り替わる）
  var lastFocus = null;                                  // モーダルを開く前にフォーカスされていた要素（閉じたとき戻す用）


  /* ------------------------------------------------------------------
     2. 希望日程の自動生成
     今日から1週間後以降の「土曜日」を3回分（午前・午後 = 計6枠）、
     セレクトボックスに追加します。
     ・開催曜日を変える  → 下の「day === 6」の数字を変更（0=日, 1=月 … 6=土）
     ・時間帯を変える    → addOpt の '10:00〜11:30' / '14:00〜15:30' を変更
     ・実際の開催日を固定したい場合は、この関数ごと消して
       HTMLの <select id="date"> に <option> を直接書いてもOKです
     ------------------------------------------------------------------ */
  (function buildDates() {
    var wd = ['日', '月', '火', '水', '木', '金', '土'];   // 曜日の表示用
    var d = new Date();
    d.setHours(0, 0, 0, 0);
    d.setDate(d.getDate() + 7);          // 今日から7日後を起点にする
    var made = 0, guard = 0;             // made: 追加した枠数 / guard: 無限ループ防止

    while (made < 6 && guard < 60) {     // 6枠そろうまで1日ずつ進めて探す
      if (d.getDay() === 6) {            // 土曜日なら
        addOpt(d, '10:00〜11:30');       //   午前の枠
        addOpt(d, '14:00〜15:30');       //   午後の枠
        made += 2;
      }
      d.setDate(d.getDate() + 1);
      guard++;
    }

    // <option>を1つ作ってセレクトボックスに追加する（例：11月21日（土） 10:00〜11:30）
    function addOpt(dt, time) {
      var label = (dt.getMonth() + 1) + '月' + dt.getDate() + '日（' + wd[dt.getDay()] + '） ' + time;
      var o = document.createElement('option');
      o.value = label;
      o.textContent = label;
      dateSel.appendChild(o);
    }
  })();


  /* ------------------------------------------------------------------
     3. モーダルの開閉
     ・HTMLで data-open-modal を付けたボタンはすべて「開く」ボタンになります
     ・Escキー、×ボタン、暗幕クリックで閉じます
     ・開いている間は、Tabキーのフォーカスがモーダル内から出ないようにしています
     ------------------------------------------------------------------ */

  // モーダル内で操作できる要素（Tabで移動できるもの）を取得
  function focusables() {
    return box.querySelectorAll('button:not([disabled]),input:not([disabled]),select:not([disabled]),[href]');
  }

  // 開く
  function openModal() {
    lastFocus = document.activeElement;                  // 今フォーカスのある要素を覚えておく
    modal.classList.add('open');                         // 表示（CSS: .modal.open）
    modal.setAttribute('aria-hidden', 'false');          // スクリーンリーダー向けの状態
    document.body.classList.add('modal-open');           // 背景スクロールを止める
    box.scrollTop = 0;
    // 最初の入力欄（完了画面のときは閉じるボタン）にフォーカス
    setTimeout(function () {
      (modal.classList.contains('is-done') ? document.getElementById('done-close') : dateSel).focus();
    }, 30);
  }

  // 閉じる
  function closeModal() {
    modal.classList.remove('open');
    modal.setAttribute('aria-hidden', 'true');
    document.body.classList.remove('modal-open');
    if (modal.classList.contains('is-done')) { resetForm(); }   // 完了画面を見たあとはフォームを初期状態に戻す
    if (lastFocus && lastFocus.focus) { lastFocus.focus(); }    // 開く前の位置にフォーカスを戻す
  }

  // フォームを初期状態に戻す
  function resetForm() {
    form.reset();
    setContactType('mail');          // 連絡方法の表示を初期状態（メール）に戻す
    modal.classList.remove('is-done');
    form.querySelectorAll('.field').forEach(function (f) { f.classList.remove('invalid'); });
  }

  // 「500円体験講座に申し込む」などのボタンにクリックイベントを設定
  document.querySelectorAll('[data-open-modal]').forEach(function (b) {
    b.addEventListener('click', openModal);
  });
  document.getElementById('modal-close').addEventListener('click', closeModal);   // ×ボタン
  document.getElementById('done-close').addEventListener('click', closeModal);    // 完了画面の「閉じる」
  modal.addEventListener('mousedown', function (e) {                              // 暗幕（白いカードの外側）クリック
    if (e.target === modal) { closeModal(); }
  });

  // キーボード操作：Escで閉じる／Tabでモーダル内をぐるぐる移動
  document.addEventListener('keydown', function (e) {
    if (!modal.classList.contains('open')) return;
    if (e.key === 'Escape') { closeModal(); return; }
    if (e.key === 'Tab') {
      var f = Array.prototype.filter.call(focusables(), function (el) {
        return el.offsetParent !== null || el === document.activeElement;   // 表示されている要素だけ
      });
      if (!f.length) return;
      var first = f[0], last = f[f.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }      // 先頭で Shift+Tab → 末尾へ
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); } // 末尾で Tab → 先頭へ
    }
  });


  /* ------------------------------------------------------------------
     4. 連絡方法（メール／電話）の切り替え
     「ご連絡方法」で選んだ種類に合わせて、入力欄のラベル・入力例・
     スマホのキーボード（メール用／数字用）を切り替えます。
     ------------------------------------------------------------------ */
  var CONTACT = {
    mail: { label: 'メールアドレス', type: 'email', mode: 'email', auto: 'email', ph: '例）mail@example.com', err: '正しいメールアドレスを入力してください。' },
    tel:  { label: '電話番号',       type: 'tel',   mode: 'tel',   auto: 'tel',   ph: '例）090-1234-5678',    err: '正しい電話番号を入力してください。（ハイフンありなしどちらでも可）' }
  };

  function currentContactType() {
    return form.querySelector('input[name="contactType"]:checked').value;   // 'mail' または 'tel'
  }

  // 入力欄の見た目と型を切り替える（clear=true なら入力済みの内容も消す）
  function setContactType(type, clear) {
    var c = CONTACT[type];
    contact.type = c.type;
    contact.setAttribute('inputmode', c.mode);
    contact.setAttribute('autocomplete', c.auto);
    contact.placeholder = c.ph;
    document.getElementById('contact-label').textContent = c.label;
    document.getElementById('contact-err').textContent = c.err;
    if (clear) { contact.value = ''; }
    form.querySelector('[data-field="contact"]').classList.remove('invalid');
  }

  form.querySelectorAll('input[name="contactType"]').forEach(function (r) {
    r.addEventListener('change', function () { setContactType(r.value, true); });
  });


  /* ------------------------------------------------------------------
     5. フォームの入力チェック
     ------------------------------------------------------------------ */

  // 指定した項目にエラー表示を付ける／外す（CSS: .field.invalid）
  function setInvalid(name, bad) {
    var f = form.querySelector('[data-field="' + name + '"]');
    f.classList.toggle('invalid', bad);
    return bad;
  }

  // 連絡先が、選んだ連絡方法（メール or 電話）の形式かどうか
  function validContact(v, type) {
    v = v.trim();
    if (type === 'mail') {
      return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v);                                              // 例）mail@example.com
    }
    return /^0\d{1,4}-?\d{1,4}-?\d{3,4}$/.test(v.replace(/[‐－ー−]/g, '-'));                   // 例）090-1234-5678（ハイフン無しもOK）
  }

  // 全項目をチェックして、OKなら true を返す。NGの項目があれば最初のNG項目にフォーカス
  function validate() {
    var bad = false, firstBad = null;
    var checks = [
      // [項目名, エラーかどうか, フォーカスを当てる要素]
      ['date',    !dateSel.value,                                          dateSel],
      ['grade',   !form.querySelector('input[name="grade"]:checked'),      form.querySelector('input[name="grade"]')],
      ['party',   !form.party.value,                                       form.party],
      ['parent',  !form.parent.value.trim(),                               form.parent],
      ['contact', !validContact(contact.value, currentContactType()),      contact],
      ['agree',   !form.agree.checked,                                     form.agree]
    ];
    checks.forEach(function (c) {
      if (setInvalid(c[0], c[1])) {
        bad = true;
        if (!firstBad) { firstBad = c[2]; }
      }
    });
    if (firstBad) { firstBad.focus(); }
    return !bad;
  }

  // 入力し直したら、その項目のエラー表示をすぐに消す
  form.addEventListener('input', function (e) {
    var f = e.target.closest('.field'); if (f) { f.classList.remove('invalid'); }
  });
  form.addEventListener('change', function (e) {
    var f = e.target.closest('.field'); if (f) { f.classList.remove('invalid'); }
  });

  // HTMLに差し込む文字列の無害化（<script>などが入力されても動かないようにする）
  function esc(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }


  /* ------------------------------------------------------------------
     6. 送信処理
     「この内容で申し込む」ボタンを押したときの動き
     ※ 現在はデモのため、入力内容はどこにも送信されません。
     ------------------------------------------------------------------ */
  form.addEventListener('submit', function (e) {
    e.preventDefault();               // ページ遷移（通常のフォーム送信）を止める
    if (!validate()) return;          // 入力に問題があればここで中断

    // 入力内容をまとめる
    var type = currentContactType();
    var data = {
      date:        dateSel.value,
      grade:       form.querySelector('input[name="grade"]:checked').value,
      party:       form.party.value,
      parent:      form.parent.value.trim(),
      contactType: CONTACT[type].label,                 // 'メールアドレス' または '電話番号'
      contact:     contact.value.trim(),
      note:        form.note.value.trim()               // アレルギー・ご要望（空でもOK）
    };

    /* ★ 実運用ではここでサーバーに送信します。例：
       fetch('https://（フォームサービスやGASのURL）', {
         method: 'POST',
         headers: { 'Content-Type': 'application/json' },
         body: JSON.stringify(data)
       });
    */

    // 完了画面に入力内容を表示
    document.getElementById('done-summary').innerHTML =
      '<div><dt>希望日程</dt><dd>' + esc(data.date) + '</dd></div>' +
      '<div><dt>学年</dt><dd>' + esc(data.grade) + '</dd></div>' +
      '<div><dt>参加人数</dt><dd>' + esc(data.party) + '</dd></div>' +
      '<div><dt>保護者名</dt><dd>' + esc(data.parent) + ' 様</dd></div>' +
      '<div><dt>' + esc(data.contactType) + '</dt><dd>' + esc(data.contact) + '</dd></div>' +
      (data.note ? '<div><dt>ご要望</dt><dd>' + esc(data.note).replace(/\n/g, '<br>') + '</dd></div>' : '');

    modal.classList.add('is-done');   // フォーム → 完了画面に切り替え（CSS: .modal.is-done）
    box.scrollTop = 0;
    document.getElementById('done-close').focus();
  });


  /* ------------------------------------------------------------------
     7. ヘッダーと追従CTAの出し分け
     FV（最初の画面）ではどちらも出さない（FVに申し込みボタンがあるため）。
     FVの申し込みボタンが画面から消えたあと：
       ・PC　　：ヘッダーを表示（下の追従CTAはPCでは使わない）
       ・スマホ：下へスクロール中 → 下の追従CTAだけ表示
                 上へスクロール中 → 上のヘッダーだけ表示
                 （上下に両方出ると、見える範囲がせまくなるため）
     モーダルが開いている間は追従CTAを隠します。
     ------------------------------------------------------------------ */
  var sticky = document.getElementById('sticky');
  var header = document.querySelector('.hd');
  var fvCta = document.querySelector('.fv .btn-lg');
  var isPC = window.matchMedia('(min-width: 860px)');
  var lastY = window.scrollY;
  var goingUp = false;

  function onScroll() {
    var y = window.scrollY;
    if (Math.abs(y - lastY) > 6) { goingUp = y < lastY; lastY = y; }   // 小さな揺れは無視して、スクロールの向きを判定
    var gone = fvCta.getBoundingClientRect().bottom < 64;              // FVの申し込みボタンが画面の上に消えたか
    var showHeader = gone && (isPC.matches || goingUp);
    var showSticky = gone && !isPC.matches && !goingUp && !modal.classList.contains('open');
    header.classList.toggle('show', showHeader);
    sticky.classList.toggle('show', showSticky);
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onScroll);
  onScroll();   // 読み込み時にも1回判定


  /* ------------------------------------------------------------------
     8. 先生紹介のスライド
     スマホは指でスワイプ（CSSの scroll-snap）。矢印ボタンとドットでも切り替えでき、
     スクロール位置に合わせてドットと矢印の状態を更新します。
     ------------------------------------------------------------------ */
  var track = document.getElementById('staff-track');
  if (track) {
    var slides = track.querySelectorAll('.staff-slide');
    var dots = document.querySelectorAll('.staff-dots button, .staff-tabs button');   // PCのドット＋スマホの名前タブ
    var arrows = document.querySelectorAll('.staff-arrow');
    var current = 0;
    function goTo(i) {
      i = Math.max(0, Math.min(slides.length - 1, i));
      track.scrollTo({ left: slides[i].offsetLeft - slides[0].offsetLeft });   // なめらかさはCSSの scroll-behavior に任せる
    }
    function update() {
      // スクロール位置にいちばん近いスライドを「表示中」とする（スマホはカードが86%幅なので幅で割らない）
      var x = track.scrollLeft, best = 0;
      slides.forEach(function (s, k) {
        if (Math.abs(s.offsetLeft - slides[0].offsetLeft - x) < Math.abs(slides[best].offsetLeft - slides[0].offsetLeft - x)) best = k;
      });
      if (x + track.clientWidth >= track.scrollWidth - 2) best = slides.length - 1;   // 右端まで来たら最後のスライド
      current = best;
      slides.forEach(function (s, k) { s.classList.toggle('is-current', k === current); });   // 表示中のスライドに印を付ける
      dots.forEach(function (d) { d.setAttribute('aria-current', Number(d.dataset.go) === current ? 'true' : 'false'); });
      arrows[0].disabled = current === 0;
      arrows[1].disabled = current === slides.length - 1;
    }
    arrows.forEach(function (btn) { btn.addEventListener('click', function () { goTo(current + Number(btn.dataset.dir)); }); });
    dots.forEach(function (d) { d.addEventListener('click', function () { goTo(Number(d.dataset.go)); }); });
    track.addEventListener('keydown', function (e) {                 // キーボードの←→でも切り替え
      if (e.key === 'ArrowRight') { e.preventDefault(); goTo(current + 1); }
      if (e.key === 'ArrowLeft')  { e.preventDefault(); goTo(current - 1); }
    });
    track.addEventListener('scroll', function () { window.requestAnimationFrame(update); }, { passive: true });
    update();
  }

  /* ------------------------------------------------------------------
     9. スクロールに合わせてふわっと表示（教室についての3つの特徴・レッスンの料理カード）
     ・画面に2割ほど入ったら表示（一度出たらそのまま）
     ・「動きを減らす」設定の人や、古いブラウザでは最初から表示したまま
     ------------------------------------------------------------------ */
  var dishes = document.querySelectorAll('.about .point, .lesson .dish');   // 特徴は1つ（article）ずつ表示
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (dishes.length && 'IntersectionObserver' in window && !reduce) {
    document.documentElement.classList.add('reveal-on');
    // 同時に複数が画面に入っても一気に出さず、順番待ちにして0.35秒ずつずらして1つずつ表示する
    var queue = [], timer = null;
    function next() {
      var el = queue.shift();
      if (!el) { timer = null; return; }
      el.classList.add('is-in');
      timer = setTimeout(next, 350);
    }
    var io = new IntersectionObserver(function (entries) {
      entries
        .filter(function (en) { return en.isIntersecting; })
        .sort(function (x, y) { return x.boundingClientRect.top - y.boundingClientRect.top; })   // 上にあるものから順に
        .forEach(function (en) { queue.push(en.target); io.unobserve(en.target); });
      if (!timer) next();
    }, { threshold: 0.25, rootMargin: '0px 0px -10% 0px' });   // 画面の下から少し入ったところで出す
    dishes.forEach(function (d) { io.observe(d); });
  }

  /* ------------------------------------------------------------------
     9-2. Instagramの写真スライダー
     同じ写真をもう1組うしろにつなげて、CSSで1組分ずつ流し続けます（切れ目のないループ）。
     コピーした写真は読み上げ・Tab移動の対象から外します。停止ボタンで止める／再開できます。
     ------------------------------------------------------------------ */
  var instaSlider = document.querySelector('.insta-slider');
  if (instaSlider) {
    var instaList = instaSlider.querySelector('.insta-grid');
    Array.prototype.slice.call(instaList.children).forEach(function (li) {
      var copy = li.cloneNode(true);
      copy.setAttribute('aria-hidden', 'true');
      copy.querySelector('img').alt = '';
      instaList.appendChild(copy);
    });
    instaList.classList.add('is-loop');
    var pauseBtn = instaSlider.querySelector('.insta-pause');
    pauseBtn.addEventListener('click', function () {
      var paused = instaSlider.classList.toggle('is-paused');
      pauseBtn.setAttribute('aria-pressed', paused ? 'true' : 'false');
      pauseBtn.setAttribute('aria-label', paused ? '写真のスライドを再生' : '写真のスライドを一時停止');
    });
  }

  /* ------------------------------------------------------------------
     10. 写真の読み込み表示
     スクロールして読み込まれる写真（loading="lazy"）は、読み込みが終わってからふわっと表示します。
     すでに読み込み済みの写真や、読み込みに失敗した写真はすぐ表示します。
     ------------------------------------------------------------------ */
  document.documentElement.classList.add('img-fade');
  document.querySelectorAll('img[loading="lazy"]').forEach(function (img) {
    function done() { img.classList.add('is-loaded'); }
    if (img.complete) { done(); }
    else { img.addEventListener('load', done, { once: true }); img.addEventListener('error', done, { once: true }); }
  });
})();
