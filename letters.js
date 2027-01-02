// 지문자 도표: 보기 바꾸기, 크게 보기, 낱말을 지문자로 쓰기.
// 스크립트가 없어도 기본 도표는 보이고, 글자를 누르면 큰 그림이 열립니다.
(() => {
  const FIRST = "ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ";
  const MIDDLE = "ㅏㅐㅑㅒㅓㅔㅕㅖㅗㅘㅙㅚㅛㅜㅝㅞㅟㅠㅡㅢㅣ";
  const LAST = ["", ..."ㄱㄲㄳㄴㄵㄶㄷㄹㄺㄻㄼㄽㄾㄿㅀㅁㅂㅄㅅㅆㅇㅈㅊㅋㅌㅍㅎ"];
  const NOT_ON_CHART = "ㄳㄵㄶㄺㄻㄼㄽㄾㄿㅀㅄ"; // 겹받침은 도표에 없습니다
  const FIRST_SYLLABLE = "가".charCodeAt(0);

  const lettersOf = (syllable) => {
    if (!/[가-힣]/.test(syllable)) return [syllable];
    const place = syllable.charCodeAt(0) - FIRST_SYLLABLE;
    return [FIRST[Math.floor(place / 588)], MIDDLE[Math.floor((place % 588) / 28)], LAST[place % 28]].filter(Boolean);
  };

  /** 수어 → ㅅㅜ, ㅇㅓ. 도표에 없는 겹받침은 짐작하지 않고 따로 알려 줍니다. */
  const spell = (text) => {
    const typed = [...text.normalize("NFC")].filter((letter) => letter.trim());
    const hangul = typed.filter((letter) => /[가-힣ㄱ-ㅎㅏ-ㅣ]/.test(letter));
    const onChart = (letter) => !NOT_ON_CHART.includes(letter);
    const syllables = hangul.map((syllable) => {
      const all = lettersOf(syllable);
      return { text: syllable, letters: all.filter(onChart), missing: all.filter((letter) => !onChart(letter)) };
    });
    return { syllables, missing: [...new Set(syllables.flatMap(({ missing }) => missing))], other: hangul.length < typed.length };
  };

  const noteOf = ({ missing, other }) => [
    missing.length ? `이 도표에 없는 겹받침이에요: ${missing.join(", ")}. 농인 선생님께 물어봐 주세요.` : "",
    other ? "한글만 지문자로 바꿀 수 있어요." : "",
  ].filter(Boolean).join(" ");

  /** 화면 낭독기에 알려 줄 말: 수어 → "수어: 지문자 4개" */
  const told = (text) => {
    const spelled = spell(text);
    const count = spelled.syllables.flatMap(({ letters }) => letters).length;
    return [count ? `${text.trim()}: 지문자 ${count}개` : "", noteOf(spelled)].filter(Boolean).join(". ");
  };

  /** 같은 글자의 다른 보기: letters/front/g.webp → letters/mirror/g.webp */
  const inView = (address, view) => address.replace(/\/letters\/(?:front|mirror|back)\//, `/letters/${view}/`);

  globalThis.KslLetters = { spell, inView, told };

  const chart = document.querySelector("[data-chart]");
  if (!chart) return;

  // ── 보기 바꾸기: 기본, 거울, 1인칭 ─────────────────────────────
  const choices = [...document.querySelectorAll('input[name="view"]')];
  const turns = [...document.querySelectorAll("[data-turn]")]; // 써 보는 칸과 크게 보는 창의 같은 단추
  let view = "front";
  let refreshLarge = () => {};

  const turn = (within) => {
    within.querySelectorAll('img[src*="/letters/"]').forEach((picture) => {
      const now = picture.getAttribute("src");
      const next = inView(now, view);
      if (next !== now) picture.src = next;
    });
    within.querySelectorAll("a[data-letter]").forEach((link) => { link.href = inView(link.getAttribute("href"), view); });
  };

  const setView = (next) => {
    view = next;
    choices.forEach((choice) => { choice.checked = choice.value === view; });
    turns.forEach((button) => button.setAttribute("aria-pressed", String(button.dataset.turn === view)));
    turn(document);
    refreshLarge();
  };

  choices.forEach((choice) => choice.addEventListener("change", () => setView(choice.value)));
  turns.forEach((button) => button.addEventListener("click", () => setView(button.dataset.turn)));
  document.querySelector("[data-views]").hidden = false;
  // 새로 고치거나 뒤로 왔을 때 브라우저가 남겨 둔 선택을 따릅니다.
  window.addEventListener("pageshow", () => setView(choices.find((choice) => choice.checked)?.value ?? "front"));

  // ── 크게 보기 ──────────────────────────────────────────────────
  const dialog = document.querySelector("[data-large]");
  if (typeof dialog?.showModal === "function") {
    const picture = dialog.querySelector("[data-large-picture]");
    const title = dialog.querySelector("[data-large-title]");
    let set = [];
    let at = 0;
    document.querySelectorAll("a[data-letter]").forEach((link) => link.setAttribute("aria-haspopup", "dialog"));

    const showLarge = () => {
      const link = set[at];
      const small = link.querySelector("img");
      const large = link.getAttribute("href");
      const [width, height] = ["width", "height"].map((side) => Number(small.getAttribute(side)));
      picture.width = width;
      picture.height = height;
      picture.alt = small.alt;
      picture.src = small.getAttribute("src"); // 큰 그림이 올 때까지 작은 그림을 보여 줍니다
      picture.style.visibility = picture.complete ? "" : "hidden"; // 느린 연결에서 앞 글자의 손이 새 이름 아래에 남지 않게 합니다
      dialog.classList.toggle("is-wide", width > height);
      const sharp = new Image();
      sharp.onload = () => { if (set[at]?.getAttribute("href") === large) picture.src = large; };
      sharp.src = large;
      const name = link.querySelector("[data-name]");
      if (title.textContent !== name.textContent) title.replaceChildren(...name.cloneNode(true).childNodes);
    };
    ["load", "error"].forEach((done) => picture.addEventListener(done, () => { picture.style.visibility = ""; }));
    const step = (by) => { at = (at + by + set.length) % set.length; showLarge(); };
    refreshLarge = () => { if (dialog.open) showLarge(); };

    document.addEventListener("click", (event) => {
      const link = event.target.closest?.("a[data-letter]");
      if (!link || event.button || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      set = [...link.closest("[data-set]").querySelectorAll("a[data-letter]")];
      at = set.indexOf(link);
      showLarge();
      dialog.showModal();
    });
    dialog.addEventListener("click", (event) => {
      const button = event.target.closest("button");
      if (event.target === dialog || button?.matches("[data-close]")) dialog.close();
      else if (button?.dataset.step) step(Number(button.dataset.step));
    });
    dialog.addEventListener("keydown", (event) => {
      if (event.key === "ArrowLeft") step(-1);
      if (event.key === "ArrowRight") step(1);
    });
  }

  // ── 낱말을 지문자로 쓰기 ───────────────────────────────────────
  const speller = document.querySelector("[data-speller]");
  const input = speller.querySelector("input");
  const result = speller.querySelector("[data-result]");
  const note = speller.querySelector("[data-note]");
  const status = speller.querySelector("[data-told]");
  const words = speller.querySelector("[data-words]");
  const SETTLED = 700; // 글자를 적는 동안에는 말하지 않고, 손이 멈추면 한 번만 알립니다 (ms)
  let waiting;
  const chartLinks = new Map([...chart.querySelectorAll("a[data-letter]")].map((link) => [link.dataset.letter, link]));

  const missingTile = (letter) => {
    const tile = document.createElement("span");
    tile.className = "spelled__missing";
    tile.append(letter, Object.assign(document.createElement("small"), { textContent: "도표에 없어요" }));
    return tile;
  };

  const syllableItem = ({ text, letters, missing }) => {
    const hands = document.createElement("span");
    hands.className = "spelled__hands";
    hands.append(...letters.map((letter) => chartLinks.get(letter).cloneNode(true)), ...missing.map(missingTile));
    const word = document.createElement("span");
    word.className = "spelled__syllable";
    word.textContent = text;
    const item = document.createElement("li");
    item.append(hands, word);
    return item;
  };

  const show = () => {
    const spelled = spell(input.value);
    result.replaceChildren(...spelled.syllables.map(syllableItem));
    turn(result);
    note.textContent = noteOf(spelled);
    [...words.children].forEach((button) => button.setAttribute("aria-pressed", String(button.textContent === input.value.trim())));
  };
  const write = () => {
    show();
    clearTimeout(waiting);
    waiting = setTimeout(() => { status.textContent = told(input.value); }, SETTLED);
  };
  input.addEventListener("input", write);
  window.addEventListener("pageshow", show); // 뒤로 왔을 때 브라우저가 되살린 글자와 그림을 맞춥니다
  speller.hidden = false;
  show();

  // 이달의 낱말: 월드의 지문자 울타리와 같은 낱말입니다. 받지 못하면 이 자리만 숨긴 채로 두고, 직접 써 보는 칸은 그대로 됩니다.
  const monthly = document.querySelector("[data-monthly]");
  const month = new Date().getMonth() + 1;
  const wordButton = (word) => {
    const button = document.createElement("button");
    button.type = "button";
    button.textContent = word;
    button.addEventListener("click", () => { input.value = word; write(); });
    return button;
  };
  const showWords = (list) => {
    const buttons = list.filter((word) => typeof word === "string").map(wordButton);
    if (!buttons.length) return;
    monthly.querySelector("[data-month]").textContent = `${month}월의 낱말로 연습하기`;
    words.append(...buttons);
    monthly.hidden = false;
    show();
  };
  fetch("words.json")
    .then((answer) => (answer.ok ? answer.json() : null))
    .then((data) => showWords(data?.months?.[month]?.words ?? []))
    .catch(() => {});
})();
