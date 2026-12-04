const buttonGroups = [
  ["Спокойные", [
    ["jade", "Jade Glass", "Нефритовое стекло с бликом и объёмным краем"],
    ["ceramic", "Black Ceramic", "Тёмная керамика с сатиновым бликом"],
    ["pearl", "Pearl Tile", "Светлый перламутр в тон сайту"],
    ["steel", "Brushed Steel", "Микрориски на матовом металле"],
    ["jade-outline", "Glass Outline", "Прозрачная панель с точной рамкой"],
  ]],
  ["Выразительные", [
    ["holo", "Holo Pass", "Опаловая переливчатая карта"],
    ["coin", "Engraved Coin", "Тёплая фаска, как на монете"],
    ["chrome", "Liquid Chrome", "Узкие отражения на полированном металле"],
    ["trace", "Circuit Trace", "Дорожки платы по краям"],
    ["anodized", "Anodized Moss", "Оливковый анодированный металл"],
  ]],
  ["Ретро и пиксели", [
    ["pixel", "Pixel Mint", "Ступенчатый край и квадратные пиксели"],
    ["glitch", "Signal Glitch", "Один короткий сдвиг цветных полос"],
    ["carbon", "Carbon Weave", "Переплетение графитовых полос"],
    ["stamp", "Clay Stamp", "Матовая терракота с краем как у штампа"],
    ["matrix", "Dot Matrix", "Световые точки, как на маленьком табло"],
  ]],
];

const textureGroups = [
  ["Для фона", [
    ["paper", "Бумажное зерно", "Тёплый фон с мелкой бумажной фактурой"],
    ["linen", "Льняное плетение", "Тонкие переплетённые линии в светлом фоне"],
    ["wash", "Пигмент", "Мягкое пятно цвета за ключевым блоком"],
    ["grid", "Чертёжная сетка", "Редкая сетка за текстом и иллюстрацией"],
  ]],
  ["Для карточек и фото", [
    ["glass", "Стеклянная кромка", "Подсвеченная грань и мягкий объём карточки"],
    ["film", "Кинорамка", "Матовая рамка и мягкая виньетка на фото"],
    ["emboss", "Тиснение", "Вдавленная внутренняя рамка вокруг изображения"],
  ]],
  ["Для мелких акцентов", [
    ["stitch", "Строчка", "Пунктир в ритме шва на ремешке"],
    ["register", "Метки чертежа", "Короткие угловые линии помогают держать композицию"],
    ["ruler", "Деления шкалы", "Микроделения вдоль кромки блока"],
  ]],
];

function make(tag, content, className) {
  const node = document.createElement(tag);
  if (content) node.textContent = content;
  if (className) node.className = className;
  return node;
}

function renderGroups(root, groups, decorate, select, initialKey) {
  for (const [heading, entries] of groups) {
    const section = make("section", "", "swatch-group");
    const grid = make("div", "", "swatch-grid");
    section.append(make("h3", heading), grid);
    root.append(section);
    for (const option of entries) {
      const button = make("button", "", "swatch");
      button.type = "button";
      button.setAttribute("aria-pressed", String(option[0] === initialKey));
      decorate(button, option);
      button.append(make("strong", option[1]), make("small", option[2]));
      button.addEventListener("click", () => {
        root.querySelectorAll(".swatch").forEach(item => item.setAttribute("aria-pressed", String(item === button)));
        select(option);
      });
      grid.append(button);
    }
  }
}

const cta = document.getElementById("cta-sample");
const liveSurface = cta.dataset.surface;
const ctaName = document.getElementById("cta-name");
const ctaDescription = document.getElementById("cta-description");
function replayMotion() {
  cta.classList.remove("play-motion");
  cta.getBoundingClientRect();
  cta.classList.add("play-motion");
}

document.getElementById("replay-motion").addEventListener("click", replayMotion);
cta.addEventListener("click", replayMotion);

renderGroups(document.getElementById("button-options"), buttonGroups, (button, [key]) => {
  const sample = make("span", "", "crypto-cta");
  sample.dataset.surface = key;
  sample.append(make("span", "✦", "crypto-cta-icon"), make("span", "Back with crypto"));
  sample.setAttribute("aria-hidden", "true");
  button.append(sample);
}, ([key, name, description]) => {
  cta.dataset.surface = key;
  ctaName.textContent = name;
  ctaDescription.textContent = description + (key === liveSurface ? " · На сайте" : "");
  replayMotion();
}, liveSurface);

const texture = document.getElementById("texture-sample");
const textureDescription = document.getElementById("texture-description");
renderGroups(document.getElementById("texture-options"), textureGroups, (button, [key]) => {
  const sample = make("span", "", "texture-chip");
  sample.dataset.treatment = key;
  sample.setAttribute("aria-hidden", "true");
  button.append(sample);
}, ([key, name, description]) => {
  texture.dataset.treatment = key;
  textureDescription.textContent = name + " · " + description + (key === "paper" ? " · На сайте" : "");
  if (texture.getBoundingClientRect().bottom < 60) {
    texture.scrollIntoView({ block: "start" });
  }
}, "paper");
