//////////////////////////////////////////////////
// USE SAME NORMALIZATION AS MAP
//////////////////////////////////////////////////
// IMPORTANT: Do NOT redefine normalizeCountry here
// It must come from map.js!!!!!!!!!!

//////////////////////////////////////////////////
// DIMENSIONS
//////////////////////////////////////////////////

const lineMargin = { top: 20, right: 150, bottom: 40, left: 150};
const lineWidth = 980 - lineMargin.left - lineMargin.right;
const lineHeight = 500 - lineMargin.top - lineMargin.bottom;

//////////////////////////////////////////////////
// GLOBALS
//////////////////////////////////////////////////

let lineSvg;
let lineData = [];
let selectedCountries = [];
let validCountries = [];

//////////////////////////////////////////////////
// SETUP SVG (USE EXISTING SVG)
//////////////////////////////////////////////////

function setupLineSvg() {
  lineSvg = d3.select("#lineChart")
    .html("")
    .append("g")
    .attr("transform", `translate(${lineMargin.left},${lineMargin.top})`);
}

//////////////////////////////////////////////////
// LOAD DATA (IDENTICAL TO MAP)
//////////////////////////////////////////////////

d3.csv("world_bank_development_indicators.csv").then(csv => {

  lineData = csv.map(d => ({
    country: normalizeCountry(d.country),
    year: +String(d.date).slice(0, 4),
    population: +d.population
  }))
  .filter(d =>
    d.country &&
    !isNaN(d.year) &&
    !isNaN(d.population) &&
    d.population > 0 &&
    d.year >= 1960 &&
    d.year <= 2020
  );

  console.log("Line data rows:", lineData.length);

  //////////////////////////////////////////////////
  // FILTER VALID COUNTRIES (NO MISSING YEARS)
  //////////////////////////////////////////////////

  const grouped = d3.group(lineData, d => d.country);

  validCountries = Array.from(grouped.entries())
    .filter(([country, values]) => {

      // Must have ALL 61 years
      if (values.length < 61) return false;

      // Must have NO invalid population
      return values.every(d => !isNaN(d.population));
    })
    .map(([country]) => country)
    .sort();

  console.log("Valid countries:", validCountries.length);

  setupLineSvg();
  initLineSelector();
  drawLineChart();
});

//////////////////////////////////////////////////
// DROPDOWN
//////////////////////////////////////////////////

function initLineSelector() {

  const select = d3.select("#countrySelect");

  select.html("");

  select.selectAll("option")
    .data(validCountries)
    .enter()
    .append("option")
    .attr("value", d => d)
    .text(d => d);

  // Default: first 2 selected
  selectedCountries = validCountries.slice(0, 2);

  updateSelectionUI();

  //////////////////////////////////////////////////
  // CLICK TO TOGGLE (NO CTRL NEEDED)
  //////////////////////////////////////////////////

  select.on("mousedown", function(event) {

    event.preventDefault(); // disables default behavior

    const option = event.target;

    if (option.tagName !== "OPTION") return;

    const value = option.value;

    if (selectedCountries.includes(value)) {
      // REMOVE
      selectedCountries = selectedCountries.filter(c => c !== value);
    } else {
      // ADD
      selectedCountries.push(value);
    }

    updateSelectionUI();
    drawLineChart();
  });
}

function updateSelectionUI() {
  d3.select("#countrySelect")
    .selectAll("option")
    .property("selected", d => selectedCountries.includes(d));
}
//////////////////////////////////////////////////
// DRAW CHART
//////////////////////////////////////////////////

function drawLineChart() {

  lineSvg.selectAll("*").remove();

  const grouped = d3.group(lineData, d => d.country);

  //////////////////////////////////////////////////
  // SCALES
  //////////////////////////////////////////////////

  const x = d3.scaleLinear()
    .domain([1960, 2020])
    .range([0, lineWidth]);

  const yMax = d3.max(selectedCountries, c =>
    d3.max(grouped.get(c), d => d.population)
  );

  const y = d3.scaleLinear()
    .domain([0, yMax * 1.05])
    .nice()
    .range([lineHeight, 0]);

  //////////////////////////////////////////////////
  // AXES
  //////////////////////////////////////////////////

  lineSvg.append("g")
    .attr("transform", `translate(0,${lineHeight})`)
    .call(d3.axisBottom(x).tickFormat(d3.format("d")));

  lineSvg.append("g")
    .call(d3.axisLeft(y));

  //////////////////////////////////////////////////
  // LINE GENERATOR
  //////////////////////////////////////////////////

  const line = d3.line()
    .x(d => x(d.year))
    .y(d => y(d.population));

  const color = d3.scaleOrdinal(d3.schemeCategory10);

  //////////////////////////////////////////////////
  // DRAW LINES
  //////////////////////////////////////////////////

  selectedCountries.forEach(country => {

    const countryData = grouped.get(country)
      .sort((a, b) => a.year - b.year);

    // Line
    lineSvg.append("path")
      .datum(countryData)
      .attr("fill", "none")
      .attr("stroke", color(country))
      .attr("stroke-width", 2)
      .attr("d", line);

    // Label
    const last = countryData[countryData.length - 1];

    lineSvg.append("text")
      .attr("x", x(last.year) + 5)
      .attr("y", y(last.population))
      .text(country)
      .style("fill", color(country))
      .style("font-size", "12px");
  });

  //////////////////////////////////////////////////
  // DEBUG
  //////////////////////////////////////////////////

  console.log("Selected:", selectedCountries);
  console.log("Lines drawn:", lineSvg.selectAll("path").size());
}