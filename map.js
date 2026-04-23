const width = 900;
const height = 500;

//  Strong normalization (both sides use this)
function normalizeCountry(name) {
  if (!name) return "";

  name = name.trim();

  const map = {
    "United States": "United States of America",
    "USA": "United States of America",

    "United Kingdom of Great Britain and Northern Ireland": "United Kingdom",
    "UK": "United Kingdom", 
    "United Kingdom": "Great Britain",
    "United Kingdom": "Britain", 
    "United Kingdom": "England", 

    "Lao PDR": "Laos", 
    "Viet Nam": "Vietnam", 

    "Korea, Rep.": "South Korea", 

    "Venezuela, RB": "Venezuela", 

    "Russian Federation": "Russia", 
    "Yemen, Rep.": "Yemen", 
    "Turkiye": "Turkey", 
    "Kyrgyz Republic": "Kyrgyzstan", 
    "Iran, Islamic Rep.": "Iran", 
    "Egypt, Arab Rep.": "Egypt"
  };

  return map[name] || name;
  
}

const svg = d3.select("#map");

// Projection
const projection = d3.geoNaturalEarth1()
  .scale(160)
  .translate([width / 2, height / 2]);

const path = d3.geoPath().projection(projection);

// Color scale
const color = d3.scaleSequential(d3.interpolateYlGnBu)
  .domain([30, 85]);

let geoData, data;

// Load data
Promise.all([
  d3.json("https://raw.githubusercontent.com/holtzy/D3-graph-gallery/master/DATA/world.geojson"),
  d3.csv("world_bank_development_indicators.csv")
]).then(([geo, csv]) => {

  geoData = geo;

  // Clean + normalize CSV
  data = csv.map(d => ({
    country: normalizeCountry(d.country),
    year: +String(d.date).slice(0, 4),   //  safer than Date parsing
    value: +d.life_expectancy_at_birth
  }))
  .filter(d =>
    d.country &&
    !isNaN(d.year) &&
    !isNaN(d.value) &&
    d.year >= 1960 &&
    d.year <= 2020
  );

  drawMap();
  drawLegend();
  updateMap(1960);
});


// Draw map
function drawMap() {
  svg.selectAll("path")
    .data(geoData.features)
    .enter()
    .append("path")
    .attr("d", path)
    .attr("stroke", "#333")
    .attr("fill", "#eee");
}


// Aggregate using Map (important)
function aggregate(year) {
  const totals = new Map();

  data
    .filter(d => d.year === year)
    .forEach(d => {
      totals.set(d.country, d.value);
    });

  return totals;
}


// Update map (normalize GEOJSON too)
function updateMap(year) {

  const totals = aggregate(year);

  svg.selectAll("path")
    .transition()
    .duration(400)
    .attr("fill", d => {

      const name = normalizeCountry(d.properties.name); // FIXED
      const val = totals.get(name);

      if (val == null) return "#eee";

      return color(val);
    });
}


// Legend (unchanged from before)
function drawLegend() {

  d3.select("#legend").remove();

  const legendWidth = 500;
  const legendHeight = 15;

  const legendSvg = d3.select("#legendContainerMap")
    .append("svg")
    .attr("id", "legend")
    .attr("width", 650)
    .attr("height", 100);

  const defs = legendSvg.append("defs");

  const gradient = defs.append("linearGradient")
    .attr("id", "gradient");

  gradient.selectAll("stop")
    .data(d3.range(30, 86, 5))
    .enter()
    .append("stop")
    .attr("offset", d => ((d - 30) / (85 - 30)) * 100 + "%")
    .attr("stop-color", d => color(d));

  legendSvg.append("rect")
    .attr("x", 75)
    .attr("y", 20)
    .attr("width", legendWidth)
    .attr("height", legendHeight)
    .style("fill", "url(#gradient)");

  const scale = d3.scaleLinear()
    .domain([30, 85])
    .range([0, legendWidth]);

  legendSvg.append("g")
    .attr("transform", "translate(75,35)")
    .call(
      d3.axisBottom(scale)
        .tickValues([30, 40, 50, 60, 70, 80, 85])
    );

  legendSvg.append("text")
    .attr("x", 75)
    .attr("y", 15)
    .style("font-size", "16px")
    .style("font-weight", "bold")
    .text("Life Expectancy at Birth");

  legendSvg.append("rect")
    .attr("x", 75)
    .attr("y", 60)
    .attr("width", 18)
    .attr("height", 18)
    .attr("fill", "#eee")
    .attr("stroke", "#333");

  legendSvg.append("text")
    .attr("x", 100)
    .attr("y", 74)
    .text("No Data");
}


// Slider - works now
d3.select("#yearSlider").on("input", function() {
  const year = +this.value;
  d3.select("#yearLabel").text(year);
  updateMap(year);
});