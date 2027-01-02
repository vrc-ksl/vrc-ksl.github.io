// 자주 묻는 질문: 주소(#faq-quest)로 들어온 질문을 펼쳐 둡니다.
// 스크립트가 없어도 질문 자리까지는 가고, 눌러서 열 수 있습니다.
(() => {
  const nameInAddress = () => {
    try {
      return decodeURIComponent(location.hash.slice(1));
    } catch {
      return ""; // 깨진 주소
    }
  };

  const openAskedQuestion = () => {
    const name = nameInAddress();
    const item = name ? document.getElementById(name) : null;
    if (item?.matches(".faq__item")) item.open = true;
  };

  window.addEventListener("hashchange", openAskedQuestion);
  openAskedQuestion();
})();
