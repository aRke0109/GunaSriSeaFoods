const STORAGE_KEY = "guna-sri-weighment-slip-v1";
const MIN_PRINT_ROWS = 7;

const $ = (selector) => document.querySelector(selector);
const itemInputs = $("#itemInputs");
const previewItems = $("#previewItems");
const rowTemplate = $("#itemRowTemplate");

const defaultData = {
  slipNumber: "857",
  slipDate: new Date().toISOString().slice(0, 10),
  customerName: "SRI ANNAPURNA TRADERS",
  village: "Bhimavaram",
  items: [
    { variety: "137", kgs: 2729, gms: 0, rate: 215 },
    { variety: "125", kgs: 3780, gms: 0, rate: 227 }
  ]
};

function indianNumber(value) {
  return Math.round(Number(value) || 0).toLocaleString("en-IN");
}

function formatDate(value) {
  if (!value) return "";
  const [year, month, day] = value.split("-");
  return `${day}-${month}-${year}`;
}

function addItem(item = { variety: "", kgs: "", gms: "", rate: "" }) {
  const row = rowTemplate.content.firstElementChild.cloneNode(true);
  row.querySelector(".item-variety").value = extractCount(item.variety);
  row.querySelector(".item-kgs").value = item.kgs ?? "";
  row.querySelector(".item-gms").value = item.gms ?? "";
  row.querySelector(".item-rate").value = item.rate ?? "";
  row.querySelectorAll("input").forEach((input) => input.addEventListener("input", update));
  row.querySelector(".remove-item").addEventListener("click", () => {
    row.remove();
    if (!itemInputs.children.length) addItem();
    update();
  });
  itemInputs.appendChild(row);
}

function getData() {
  return {
    slipNumber: $("#slipNumber").value.trim(),
    slipDate: $("#slipDate").value,
    customerName: $("#customerName").value.trim(),
    village: $("#village").value.trim(),
    items: [...itemInputs.rows].map((row) => ({
      variety: row.querySelector(".item-variety").value.trim(),
      kgs: Number(row.querySelector(".item-kgs").value) || 0,
      gms: Math.min(999, Math.max(0, Number(row.querySelector(".item-gms").value) || 0)),
      rate: Number(row.querySelector(".item-rate").value) || 0
    }))
  };
}

function save(data) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  const status = $("#saveStatus");
  status.textContent = "Saved locally";
  clearTimeout(save.timeout);
  save.timeout = setTimeout(() => { status.textContent = "All changes saved"; }, 500);
}

function update() {
  const data = getData();
  $("#previewNumber").textContent = data.slipNumber || "—";
  $("#previewDate").textContent = formatDate(data.slipDate);
  $("#previewCustomer").textContent = data.customerName || "—";
  $("#previewVillage").textContent = data.village || "—";

  previewItems.replaceChildren();
  let totalGrams = 0;
  let totalAmount = 0;

  data.items.forEach((item) => {
    const weight = item.kgs + item.gms / 1000;
    const amount = Math.round(weight * item.rate);
    totalGrams += item.kgs * 1000 + item.gms;
    totalAmount += amount;

    const row = document.createElement("tr");
    row.innerHTML = `
      <td>${escapeHtml(formatVariety(item.variety))}</td>
      <td>${item.kgs ? indianNumber(item.kgs) : ""}</td>
      <td>${String(item.gms || 0).padStart(3, "0")}</td>
      <td>${item.rate ? indianNumber(item.rate) : ""}</td>
      <td>${amount ? indianNumber(amount) : ""}</td>
    `;
    previewItems.appendChild(row);
  });

  for (let i = data.items.length; i < MIN_PRINT_ROWS; i += 1) {
    const row = document.createElement("tr");
    row.innerHTML = "<td></td><td></td><td></td><td></td><td></td>";
    previewItems.appendChild(row);
  }

  const totalKgs = Math.floor(totalGrams / 1000);
  const remainingGms = totalGrams % 1000;
  $("#totalKgs").textContent = indianNumber(totalKgs);
  $("#totalGms").textContent = String(remainingGms).padStart(3, "0");
  $("#previewTotal").textContent = indianNumber(totalAmount);
  $("#editorTotal").textContent = `₹${indianNumber(totalAmount)}`;
  save(data);
}

function escapeHtml(value) {
  const element = document.createElement("div");
  element.textContent = value;
  return element.innerHTML;
}

function load(data) {
  $("#slipNumber").value = data.slipNumber ?? "";
  $("#slipDate").value = data.slipDate || defaultData.slipDate;
  $("#customerName").value = data.customerName ?? "";
  $("#village").value = data.village ?? "";
  itemInputs.replaceChildren();
  (data.items?.length ? data.items : [{}]).forEach(addItem);
  update();
}

document.querySelectorAll("#slipNumber, #slipDate, #customerName, #village")
  .forEach((input) => input.addEventListener("input", update));

$("#addItemButton").addEventListener("click", () => {
  addItem();
  update();
  itemInputs.lastElementChild.querySelector("input").focus();
});

$("#printButton").addEventListener("click", () => window.print());
$("#downloadPdfButton").addEventListener("click", downloadPdf);

$("#resetButton").addEventListener("click", () => {
  const today = new Date().toISOString().slice(0, 10);
  load({ slipNumber: "", slipDate: today, customerName: "", village: "", items: [{}] });
  $("#slipNumber").focus();
});

let storedData;
try {
  storedData = JSON.parse(localStorage.getItem(STORAGE_KEY));
} catch {
  storedData = null;
}
load(storedData || defaultData);

async function downloadPdf() {
  const button = $("#downloadPdfButton");
  const previousText = button.innerHTML;
  button.disabled = true;
  button.textContent = "Creating PDF...";

  try {
    if (!window.PDFLib) throw new Error("PDF library did not load");

    const { PDFDocument, StandardFonts, rgb } = PDFLib;
    const data = getData();
    const pdf = await PDFDocument.create();
    const page = pdf.addPage([595.28, 841.89]);
    const regular = await pdf.embedFont(StandardFonts.Helvetica);
    const bold = await pdf.embedFont(StandardFonts.HelveticaBold);
    const serifBold = await pdf.embedFont(StandardFonts.TimesRomanBold);
    const navy = rgb(0.055, 0.18, 0.35);
    const blue = rgb(0.12, 0.39, 0.73);
    const red = rgb(0.82, 0.1, 0.1);
    const black = rgb(0.02, 0.04, 0.08);
    const borderX = 45;
    const borderY = 45;
    const borderW = 505;
    const borderH = 752;

    page.drawRectangle({
      x: borderX, y: borderY, width: borderW, height: borderH,
      borderColor: navy, borderWidth: 1.5
    });

    page.drawRectangle({ x: 140, y: 738, width: 62, height: 38, color: rgb(0.02, 0.5, 0.72) });
    page.drawText("G", { x: 155, y: 744, size: 26, font: serifBold, color: rgb(1, 1, 1) });
    centerText(page, "GUNA SRI SEA FOODS", 225, 747, 19, serifBold, blue, 455);
    centerText(page, "Flot No 103 Alakananda Tower, Narasayya Agraharam, Bhimavaram-534201.", 70, 714, 10, bold, blue, 525);
    centerText(page, "West Godavari Dt  AP. Cell: 9110575745", 70, 696, 10, bold, blue, 525);
    centerText(page, "WEIGHMENT SLIP", 70, 666, 15, bold, navy, 525);

    page.drawText("No.", { x: 58, y: 633, size: 10.5, font: bold, color: navy });
    page.drawText(cleanPdfText(data.slipNumber || "-"), { x: 79, y: 633, size: 10.5, font: bold, color: red });
    const dateText = `Date: ${formatDate(data.slipDate)}`;
    page.drawText(dateText, { x: 537 - regular.widthOfTextAtSize(dateText, 10.5), y: 633, size: 10.5, font: regular, color: black });
    page.drawText("Name:", { x: 58, y: 605, size: 10.5, font: regular, color: navy });
    page.drawText(cleanPdfText(data.customerName || "-"), { x: 94, y: 605, size: 10.5, font: bold, color: black });
    page.drawText("Village/Town:", { x: 58, y: 579, size: 10.5, font: regular, color: navy });
    page.drawText(cleanPdfText(data.village || "-"), { x: 125, y: 579, size: 10.5, font: regular, color: black });

    const x = [88, 238, 298, 358, 428, 508];
    const tableTop = 548;
    const headerH = 36;
    const rowH = 38;
    const rows = Math.max(MIN_PRINT_ROWS, data.items.length);
    const totalH = 40;
    const tableBottom = tableTop - headerH - rows * rowH - totalH;

    for (const lineX of x) {
      page.drawLine({ start: { x: lineX, y: tableTop }, end: { x: lineX, y: tableBottom }, thickness: .8, color: navy });
    }
    const horizontalLines = [tableTop, tableTop - headerH];
    for (let i = 1; i <= rows; i += 1) horizontalLines.push(tableTop - headerH - i * rowH);
    horizontalLines.push(tableBottom);
    horizontalLines.forEach((lineY, index) => {
      page.drawLine({
        start: { x: x[0], y: lineY }, end: { x: x[x.length - 1], y: lineY },
        thickness: index === 0 || index === 1 || index >= horizontalLines.length - 2 ? .8 : .3,
        color: index === 0 || index === 1 || index >= horizontalLines.length - 2 ? navy : rgb(.72, .75, .8)
      });
    });

    const headers = ["Variety / Count", "Kgs.", "Gms.", "RATE", "Rs."];
    headers.forEach((text, index) => {
      drawCenteredCell(page, text, x[index], x[index + 1], tableTop - 23, 9, bold, navy);
    });

    let totalGrams = 0;
    let totalAmount = 0;
    data.items.forEach((item, index) => {
      const y = tableTop - headerH - index * rowH - 24;
      const amount = Math.round((item.kgs + item.gms / 1000) * item.rate);
      totalGrams += item.kgs * 1000 + item.gms;
      totalAmount += amount;
      drawPdfVariety(page, item.variety, x[0] + 7, y, regular, black);
      page.drawText(item.kgs ? indianNumber(item.kgs) : "", { x: x[1] + 7, y, size: 9.5, font: regular, color: black });
      page.drawText(String(item.gms || 0).padStart(3, "0"), { x: x[2] + 7, y, size: 9.5, font: regular, color: black });
      page.drawText(item.rate ? indianNumber(item.rate) : "", { x: x[3] + 7, y, size: 9.5, font: regular, color: black });
      page.drawText(amount ? indianNumber(amount) : "", { x: x[4] + 7, y, size: 9.5, font: regular, color: black });
    });

    const totalY = tableBottom + 15;
    drawRightCell(page, "TOTAL", x[0], x[1], totalY, 10, bold, navy);
    page.drawText(indianNumber(Math.floor(totalGrams / 1000)), { x: x[1] + 7, y: totalY, size: 10, font: bold, color: black });
    page.drawText(String(totalGrams % 1000).padStart(3, "0"), { x: x[2] + 7, y: totalY, size: 10, font: bold, color: black });
    page.drawText(indianNumber(totalAmount), { x: x[4] + 7, y: totalY, size: 10, font: bold, color: black });
    page.drawText("Signature", { x: 466, y: 70, size: 10, font: bold, color: navy });

    const bytes = await pdf.save();
    const blob = new Blob([bytes], { type: "application/pdf" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `weighment-slip-${safeFilePart(data.slipNumber || "new")}.pdf`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  } catch (error) {
    alert(`Could not create the PDF: ${error.message}`);
  } finally {
    button.disabled = false;
    button.innerHTML = previousText;
  }
}

function centerText(page, text, left, y, size, font, color, right) {
  const cleaned = cleanPdfText(text);
  const width = font.widthOfTextAtSize(cleaned, size);
  page.drawText(cleaned, { x: left + ((right - left) - width) / 2, y, size, font, color });
}

function drawCenteredCell(page, text, left, right, y, size, font, color) {
  const width = font.widthOfTextAtSize(text, size);
  page.drawText(text, { x: left + ((right - left) - width) / 2, y, size, font, color });
}

function drawRightCell(page, text, left, right, y, size, font, color) {
  const width = font.widthOfTextAtSize(text, size);
  page.drawText(text, { x: right - width - 7, y, size, font, color });
}

function cleanPdfText(value) {
  return String(value ?? "")
    .replace(/[^\x20-\x7E]/g, "c")
    .slice(0, 80);
}

function formatVariety(value) {
  const count = extractCount(value);
  return count ? `HO/V ${count}ᶜ` : "";
}

function extractCount(value) {
  const match = String(value ?? "").match(/\d+/);
  return match ? match[0] : "";
}

function drawPdfVariety(page, value, x, y, font, color) {
  const count = extractCount(value);
  if (!count) return;
  const base = `HO/V ${count}`;
  page.drawText(base, { x, y, size: 9.5, font, color });
  page.drawText("c", {
    x: x + font.widthOfTextAtSize(base, 9.5) + 1,
    y: y + 4,
    size: 6,
    font,
    color
  });
}

function safeFilePart(value) {
  return String(value).replace(/[^a-z0-9_-]+/gi, "-");
}
