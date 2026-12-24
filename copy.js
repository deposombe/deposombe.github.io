const copyWords = {
  de: { copied: "Kopiert", press: "⌘C drücken" },
  zh: { copied: "已拷贝", press: "请按 ⌘C" },
  ja: { copied: "コピーしました", press: "⌘Cを押してください" },
}[document.documentElement.lang.split("-")[0]] || { copied: "Copied", press: "Press ⌘C" };

document.querySelectorAll("button.copy").forEach((button) => {
  const label = button.textContent;
  const say = (text) => {
    button.textContent = text;
    setTimeout(() => { button.textContent = label; }, 1800);
  };
  button.addEventListener("click", async () => {
    try {
      await navigator.clipboard.writeText(button.dataset.copy);
      say(copyWords.copied);
      return;
    } catch (e) {}
    const code = button.parentElement.querySelector("code");
    const range = document.createRange();
    range.selectNodeContents(code);
    const selection = getSelection();
    selection.removeAllRanges();
    selection.addRange(range);
    let copied = false;
    try { copied = document.execCommand("copy"); } catch (e) {}
    say(copied ? copyWords.copied : copyWords.press);
  });
});
