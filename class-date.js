// 수업 날짜가 있을 때만 일합니다. 스크립트가 꺼져 있어도 한국 시간은 글로 보입니다.
(() => {
  const card = document.querySelector("[data-class-end]");
  if (!card) return;

  const LONGEST_WAIT = 24 * 60 * 60 * 1000; // 브라우저 타이머는 24일을 넘기지 못합니다

  // 수업이 끝나면 날짜 대신 "디스코드에서 확인해요"를 보여 줍니다.
  const swapWhenOver = () => {
    const isOver = Date.now() >= Date.parse(card.dataset.classEnd);
    document.querySelectorAll('[data-class-when="before"]').forEach((element) => { element.hidden = isOver; });
    document.querySelectorAll('[data-class-when="after"]').forEach((element) => { element.hidden = !isOver; });
  };

  // 한국과 시각이 다른 곳에서만 내 시간을 덧붙입니다.
  const showLocalTime = () => {
    const local = card.querySelector("[data-class-local]");
    if (!local) return;
    const start = new Date(card.dataset.classStart);
    const write = (locale, zone) =>
      new Intl.DateTimeFormat(locale, {
        month: "short", day: "numeric", weekday: "short", hour: "numeric", minute: "2-digit", ...zone,
      }).format(start);
    local.querySelectorAll("[data-class-local-text]").forEach((element) => {
      element.textContent = write(element.dataset.classLocalText);
    });
    local.hidden = write("en-US") === write("en-US", { timeZone: "Asia/Seoul" });
  };

  const refresh = () => {
    swapWhenOver();
    showLocalTime();
  };

  // 화면을 켜 둔 채로 수업이 끝나도 바뀝니다.
  const waitForTheEnd = () => {
    const left = Date.parse(card.dataset.classEnd) - Date.now();
    if (left <= 0) return;
    setTimeout(() => {
      swapWhenOver();
      waitForTheEnd();
    }, Math.min(left, LONGEST_WAIT));
  };

  refresh();
  waitForTheEnd();
  document.addEventListener("visibilitychange", refresh);
  window.addEventListener("pageshow", refresh);
})();
