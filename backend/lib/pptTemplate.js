const fs = require("fs");
const path = require("path");
const PptxGenJS = require("pptxgenjs");

const ASSETS = path.join(__dirname, "..", "assets", "ppt-template");

const COLORS = {
  cream: "FFF3E0",
  cream2: "FFF4E0",
  green: "0B513C",
  rose: "D25E68",
  gold: "FFC000",
  goldDark: "CA820C",
  dark: "3C3250",
  white: "FFFFFF",
};

const DEFAULT_DOSHAS = [
  { label: "Kaal sarp dosh", value: "", note: "" },
  { label: "Mangal Dosh", value: "", note: "" },
  { label: "Pitra Dosh", value: "", note: "" },
  { label: "Bandhan yog", value: "", note: "" },
  { label: "Pishach yog", value: "", note: "" },
  { label: "Tona totka", value: "", note: "" },
  { label: "Nazar dosh", value: "", note: "" },
  { label: "Positivity", value: "", note: "" },
];

const DEFAULT_PLANETS = [
  { name: "Sun", strength: "", remedy: "" },
  { name: "Moon", strength: "", remedy: "" },
  { name: "Mercury", strength: "", remedy: "" },
  { name: "Venus", strength: "", remedy: "" },
  { name: "Jupiter", strength: "", remedy: "" },
  { name: "Saturn", strength: "", remedy: "" },
  { name: "Rahu", strength: "", remedy: "" },
  { name: "Ketu", strength: "", remedy: "" },
  { name: "Mangal", strength: "", remedy: "" },
];

function asset(name) {
  const filePath = path.join(ASSETS, name);
  return fs.existsSync(filePath) ? filePath : null;
}

function addImageSafe(slide, fileName, options) {
  const filePath = asset(fileName);
  if (!filePath) return;
  try {
    slide.addImage({ path: filePath, ...options });
  } catch (error) {
    console.warn(`PPT image skipped (${fileName}):`, error.message);
  }
}

function formatReadingDate(value) {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  return `${String(date.getDate()).padStart(2, "0")}/${months[date.getMonth()]}/${date.getFullYear()}`;
}

function formatDisplayDate(value) {
  if (!value) return "N/A";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  return `${date.getDate()} ${months[date.getMonth()]} ${date.getFullYear()}`;
}

function toLines(value) {
  if (Array.isArray(value)) {
    return value.map((item) => String(item || "").trim()).filter(Boolean);
  }
  return String(value || "")
    .split(/\r?\n/)
    .map((item) => item.replace(/^[-•]\s+/, "").trim())
    .filter(Boolean);
}

function chunk(items, size) {
  const groups = [];
  for (let i = 0; i < items.length; i += size) {
    groups.push(items.slice(i, i + size));
  }
  return groups.length ? groups : [[]];
}

function creamSlide(pptx) {
  const slide = pptx.addSlide();
  slide.addShape(pptx.ShapeType.rect, {
    x: 0,
    y: 0,
    w: 13.33,
    h: 7.5,
    fill: { color: COLORS.cream },
    line: { color: COLORS.cream },
  });
  return slide;
}

function addHeaderBar(slide, pptx) {
  slide.addShape(pptx.ShapeType.rect, {
    x: 0,
    y: 0,
    w: 13.33,
    h: 1.12,
    fill: { color: COLORS.cream2 },
    line: { color: COLORS.cream2 },
  });
}

function addLeftTriangle(slide, pptx) {
  slide.addShape(pptx.ShapeType.rtTriangle, {
    x: 0,
    y: 0,
    w: 5.08,
    h: 7.5,
    fill: { color: COLORS.cream2 },
    line: { color: COLORS.cream2 },
  });
}

function addRightTriangle(slide, pptx) {
  slide.addShape(pptx.ShapeType.rtTriangle, {
    x: 6.05,
    y: 0.19,
    w: 7.5,
    h: 7.12,
    fill: { color: COLORS.cream2 },
    line: { color: COLORS.cream2 },
    flipH: true,
  });
}

function addTitle(slide, text, options = {}) {
  slide.addText(text, {
    x: options.x ?? 0.57,
    y: options.y ?? 0.05,
    w: options.w ?? 11.5,
    h: options.h ?? 1.0,
    fontSize: options.fontSize ?? 32,
    bold: true,
    color: COLORS.green,
    fontFace: "Calibri",
    margin: 0,
  });
}

function addBody(slide, items, options = {}) {
  const bullets = (items.length ? items : ["Details to be added."]).map((item) => ({
    text: item,
    options: {
      bullet: options.bullet !== false,
      breakLine: true,
      color: COLORS.green,
      fontSize: options.fontSize || 15,
    },
  }));

  slide.addText(bullets, {
    x: options.x || 5.01,
    y: options.y || 1.35,
    w: options.w || 7.53,
    h: options.h || 5.8,
    fontFace: "Calibri",
    valign: "top",
    paraSpaceAfter: options.paraSpaceAfter || 8,
  });
}

function normalizeData(data = {}) {
  const clientInfo = data.clientInfo || {};
  const queryInfo = data.queryInfo || {};
  const kundli = data.kundli || {};
  const problems = toLines(queryInfo.problems);
  const predictions = toLines(data.predictions || data.solutionInfo?.recommendations);
  const scannerUpay = toLines(data.scannerUpay || data.solutionInfo?.notes);
  const kundliUpay = toLines(data.kundliUpay || data.solutionInfo?.recommendations);

  return {
    clientInfo: {
      name: clientInfo.name || "Client",
      email: clientInfo.email || "",
      phone: clientInfo.phone || "",
      dateOfBirth: clientInfo.dateOfBirth || "",
      placeOfBirth: clientInfo.placeOfBirth || "",
      timeOfBirth: clientInfo.timeOfBirth || "",
    },
    queryInfo: {
      queryType: queryInfo.queryType || "Astrology",
      date: queryInfo.date || "",
      problems,
    },
    scannerReading: {
      readingDate: data.scannerReading?.readingDate || queryInfo.date || "",
      doshas: (data.scannerReading?.doshas?.length ? data.scannerReading.doshas : DEFAULT_DOSHAS).map((item, index) => ({
        ...(DEFAULT_DOSHAS[index] || {}),
        ...item,
      })),
      planets: (data.scannerReading?.planets?.length ? data.scannerReading.planets : DEFAULT_PLANETS).map((item, index) => ({
        ...(DEFAULT_PLANETS[index] || {}),
        ...item,
      })),
    },
    scannerUpay,
    kundli: {
      lagan: kundli.lagan || "",
      rashi: kundli.rashi || "",
      dasha: kundli.dasha || "",
      shaniSadeSatti: kundli.shaniSadeSatti || "",
      personalityNotes: kundli.personalityNotes || "",
      rinNotes: kundli.rinNotes || "",
    },
    predictions,
    kundliUpay,
  };
}

function addCoverSlide(pptx) {
  const slide = creamSlide(pptx);
  addImageSafe(slide, "image2.svg", { x: 0, y: 0.01, w: 3.06, h: 2.44 });
  addImageSafe(slide, "image1.svg", { x: 2.95, y: 1.71, w: 7.43, h: 4.07 });
  slide.addText("®", {
    x: 10.28,
    y: 3.49,
    w: 1.02,
    h: 0.84,
    fontSize: 28,
    color: COLORS.green,
    fontFace: "Calibri",
  });
  slide.addText("Unlock your destiny", {
    x: 4.4,
    y: 5.09,
    w: 4.6,
    h: 0.57,
    align: "center",
    bold: true,
    italic: true,
    fontSize: 22,
    color: COLORS.green,
    fontFace: "Georgia",
  });
  addImageSafe(slide, "image2.svg", { x: 10.14, y: 4.97, w: 3.19, h: 2.53 });
}

function addBrandPanelSlide(pptx, panelContent) {
  const slide = creamSlide(pptx);
  addImageSafe(slide, "image1.svg", { x: 0.35, y: 1.71, w: 6.2, h: 3.4 });
  slide.addShape(pptx.ShapeType.rect, {
    x: 6.43,
    y: 0,
    w: 6.91,
    h: 7.5,
    fill: { color: COLORS.dark },
    line: { color: COLORS.dark },
  });
  addImageSafe(slide, "image4.png", { x: 7.72, y: 0, w: 4.32, h: 2.17 });
  addImageSafe(slide, "image3.svg", { x: 10.52, y: 5.29, w: 2.82, h: 2.22 });
  slide.addText("Unlock your destiny", {
    x: 0.4,
    y: 5.09,
    w: 5.8,
    h: 0.67,
    italic: true,
    bold: true,
    fontSize: 20,
    color: COLORS.green,
    fontFace: "Georgia",
  });
  panelContent(slide);
  return slide;
}

function addAboutSlide(pptx) {
  addBrandPanelSlide(pptx, (slide) => {
    slide.addText('"', {
      x: 7.26,
      y: 0.89,
      w: 0.86,
      h: 0.8,
      fontSize: 48,
      color: COLORS.white,
      fontFace: "Georgia",
    });
    slide.addText("Revolutionizing spiritual wellness", {
      x: 7.24,
      y: 1.45,
      w: 5.22,
      h: 0.7,
      fontSize: 20,
      italic: true,
      color: COLORS.white,
      fontFace: "Georgia",
    });
    slide.addText("for the digital age", {
      x: 7.24,
      y: 2.15,
      w: 5.5,
      h: 0.45,
      fontSize: 18,
      italic: true,
      color: COLORS.white,
      fontFace: "Georgia",
    });
    slide.addText("Priyanka Aeron, Founder", {
      x: 6.98,
      y: 3.15,
      w: 5.74,
      h: 0.4,
      fontSize: 18,
      bold: true,
      color: COLORS.rose,
      fontFace: "Calibri",
    });
    slide.addText("Astrologer, Vastu specialist, Energy Healer, Numerologist and Tarot Reader", {
      x: 6.98,
      y: 3.55,
      w: 5.74,
      h: 0.7,
      fontSize: 14,
      color: COLORS.white,
      fontFace: "Calibri",
    });
    slide.addText("www.tathasstu.com", {
      x: 8.62,
      y: 4.79,
      w: 3.0,
      h: 0.44,
      fontSize: 14,
      bold: true,
      color: COLORS.cream,
      fontFace: "Calibri",
    });
  });
}

function addProfileSlide(pptx, data) {
  const slide = creamSlide(pptx);
  addImageSafe(slide, "image5.jpeg", { x: 0, y: 0, w: 7.03, h: 7.5 });
  addTitle(slide, "Profile", { x: 7.27, y: 0.48, fontSize: 36 });
  const profileLines = [
    `Name – ${data.clientInfo.name}`,
    `Date of birth – ${formatDisplayDate(data.clientInfo.dateOfBirth)}`,
    `Birth of place – ${data.clientInfo.placeOfBirth || "N/A"}`,
    `Birth time – ${data.clientInfo.timeOfBirth || "N/A"}`,
    `Issue – ${data.queryInfo.problems.join(", ") || "N/A"}`,
  ];
  const startY = 1.87;
  profileLines.forEach((line, index) => {
    const y = startY + index * 0.72;
    slide.addShape(pptx.ShapeType.ellipse, {
      x: 7.35,
      y: y + 0.08,
      w: 0.28,
      h: 0.28,
      fill: { color: COLORS.gold },
      line: { color: COLORS.gold },
    });
    slide.addText(line, {
      x: 7.78,
      y,
      w: 5.2,
      h: 0.55,
      fontSize: 16,
      color: COLORS.green,
      fontFace: "Calibri",
      valign: "middle",
    });
  });
}

function addLeftArtContentSlide(pptx, { title, titleX, items, image, imageOpts, fontSize }) {
  const slide = creamSlide(pptx);
  addHeaderBar(slide, pptx);
  addLeftTriangle(slide, pptx);
  addImageSafe(slide, image, imageOpts);
  addTitle(slide, title, { x: titleX, y: -0.05, fontSize: 30 });
  addBody(slide, items, { x: 5.01, y: 1.28, w: 7.53, h: 5.9, fontSize: fontSize || 14 });
}

function addScannerReadingSlide(pptx, data) {
  const doshaText = data.scannerReading.doshas.map((item) => {
    const value = item.value ? ` – ${item.value}` : "";
    const note = item.note ? `, ${item.note}` : "";
    return `${item.label}${value}${note}`.trim();
  });
  const planetText = data.scannerReading.planets
    .filter((item) => item.strength || item.remedy)
    .map((item) => {
      const strength = item.strength ? ` – ${item.strength}` : "";
      const remedy = item.remedy ? ` – ${item.remedy}` : "";
      return `${item.name}${strength}${remedy}`;
    });
  addLeftArtContentSlide(pptx, {
    title: `Reading on ${formatReadingDate(data.scannerReading.readingDate) || "consultation date"}`,
    titleX: 0.6,
    items: [...doshaText, ...planetText],
    image: "image7.png",
    imageOpts: { x: -0.01, y: 1.35, w: 4.49, h: 6.15 },
    fontSize: 13,
  });
}

function addUpaySlides(pptx, title, items) {
  const groups = chunk(items, 12);
  groups.forEach((group, index) => {
    addLeftArtContentSlide(pptx, {
      title: index === 0 ? title : `${title} (contd…)`,
      titleX: 5.98,
      items: group,
      image: "image7.png",
      imageOpts: { x: -0.01, y: 1.35, w: 4.49, h: 6.15 },
      fontSize: 14,
    });
  });
}

function addKundliImageSlide(pptx) {
  const slide = creamSlide(pptx);
  addHeaderBar(slide, pptx);
  addRightTriangle(slide, pptx);
  addTitle(slide, "Lagan Kundli", { x: 0.57, y: -0.05, fontSize: 32 });
  addImageSafe(slide, "image9.png", { x: 1.4, y: 1.93, w: 4.52, h: 3.75 });
  addImageSafe(slide, "image8.png", { x: 7.64, y: 2.4, w: 5.13, h: 5.1 });
}

function addKundliPredictionSlide(pptx, data) {
  const slide = creamSlide(pptx);
  addHeaderBar(slide, pptx);
  addRightTriangle(slide, pptx);
  addTitle(slide, "Kundli prediction", { x: 0.57, y: -0.05, fontSize: 32 });
  addImageSafe(slide, "image8.png", { x: 7.64, y: 2.4, w: 5.13, h: 5.1 });
  const lines = [
    data.kundli.lagan ? `Lagan – ${data.kundli.lagan}` : null,
    data.kundli.rashi ? `Rashi – ${data.kundli.rashi}` : null,
    data.kundli.dasha ? `Dasha – ${data.kundli.dasha}` : null,
    data.kundli.shaniSadeSatti ? `Shani ki sade Satti – ${data.kundli.shaniSadeSatti}` : null,
    data.kundli.personalityNotes || null,
    data.kundli.rinNotes || null,
  ].filter(Boolean);
  addBody(slide, lines.length ? lines : ["Kundli details to be added."], {
    x: 0.57,
    y: 1.28,
    w: 5.75,
    h: 5.75,
    fontSize: 15,
    bullet: true,
  });
}

function addPredictionSlides(pptx, predictions) {
  const groups = chunk(predictions.length ? predictions : ["Predictions to be added."], 10);
  groups.forEach((group, index) => {
    const slide = creamSlide(pptx);
    addHeaderBar(slide, pptx);
    addLeftTriangle(slide, pptx);
    addImageSafe(slide, "image10.png", { x: 0, y: 1.58, w: 4.96, h: 5.81 });
    addTitle(slide, index === 0 ? "Prediction" : "Prediction to be contd…..", { x: 0.63, y: 0.01, fontSize: 30 });
    addBody(slide, group, { x: 5.82, y: 1.44, w: 6.77, h: 5.76, fontSize: 15 });
  });
}

function addThanksSlide(pptx) {
  addBrandPanelSlide(pptx, (slide) => {
    slide.addText("Thanks a lot", {
      x: 6.72,
      y: 1.55,
      w: 6.0,
      h: 0.7,
      fontSize: 32,
      bold: true,
      color: COLORS.white,
      fontFace: "Georgia",
    });
    slide.addText("For any doubts please contact – 9109118888", {
      x: 6.72,
      y: 2.3,
      w: 6.0,
      h: 0.55,
      fontSize: 16,
      color: COLORS.cream,
      fontFace: "Calibri",
    });
    slide.addText("Priyanka Aeron, Founder", {
      x: 6.98,
      y: 3.35,
      w: 5.74,
      h: 0.4,
      fontSize: 18,
      bold: true,
      color: COLORS.rose,
      fontFace: "Calibri",
    });
    slide.addText("Astrologer, Vastu specialist, Energy Healer, Numerologist and Tarot Reader", {
      x: 6.98,
      y: 3.75,
      w: 5.74,
      h: 0.7,
      fontSize: 14,
      color: COLORS.white,
      fontFace: "Calibri",
    });
    slide.addText("www.tathasstu.com", {
      x: 8.62,
      y: 4.79,
      w: 3.0,
      h: 0.44,
      fontSize: 14,
      bold: true,
      color: COLORS.cream,
      fontFace: "Calibri",
    });
  });
}

async function buildSolutionPPT(queryId, rawData) {
  const data = normalizeData(rawData);
  const pptx = new PptxGenJS();
  pptx.defineLayout({ name: "TATHASSTU_WIDE", width: 13.33, height: 7.5 });
  pptx.layout = "TATHASSTU_WIDE";
  pptx.author = "Tathasstu";
  pptx.title = `${data.clientInfo.name} - Astrology Solution`;
  pptx.subject = `Solution PPT for ${queryId}`;

  addCoverSlide(pptx);
  addAboutSlide(pptx);
  addProfileSlide(pptx, data);
  addScannerReadingSlide(pptx, data);
  addUpaySlides(pptx, "Upay as per scanner", data.scannerUpay);
  addKundliImageSlide(pptx);
  addKundliPredictionSlide(pptx, data);
  addPredictionSlides(pptx, data.predictions);
  addUpaySlides(pptx, "Upay as per Kundli", data.kundliUpay);
  addThanksSlide(pptx);

  return pptx.write({ outputType: "nodebuffer" });
}

module.exports = {
  buildSolutionPPT,
  DEFAULT_DOSHAS,
  DEFAULT_PLANETS,
};
