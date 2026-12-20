
import * as d3 from "d3";
import { useEffect, useMemo, useRef, useState } from "react";

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:3001";

const WIDTH = 500;
const HEIGHT = 300;
const MARGIN = { top: 20, right: 20, bottom: 40, left: 50 };

const INITIAL_X = [0, 6];
const INITIAL_Y = [0, 25];

function getDomains(points) {
  if (points.length === 0) {
    return {
      x: [...INITIAL_X],
      y: [...INITIAL_Y],
    };
  }

  const xExtent = d3.extent(points, (d) => Number(d.x));
  const yExtent = d3.extent(points, (d) => Number(d.y));

  const xPadding = (xExtent[1] - xExtent[0]) * 0.05 || 1;
  const yPadding = (yExtent[1] - yExtent[0]) * 0.05 || 1;

  return {
    x: [xExtent[0] - xPadding, xExtent[1] + xPadding],
    y: [yExtent[0] - yPadding, yExtent[1] + yPadding],
  };
}


function linearRegression(points) {
  if (points.length < 2) return null;

  const meanX = d3.mean(points, d => Number(d.x));
  const meanY = d3.mean(points, d => Number(d.y));

  let numerator = 0;
  let denominator = 0;
  let totalY = 0;

  for (const point of points) {
    const dx = Number(point.x) - meanX;
    const dy = Number(point.y) - meanY;

    numerator += dx * dy;
    denominator += dx * dx;
    totalY += dy * dy;
  }

  if (denominator === 0) return null;

  const slope = numerator / denominator;
  const intercept = meanY - slope * meanX;

  const rSquared = totalY === 0 ? 1 : (numerator * numerator) / (denominator * totalY);
  return { slope, intercept, rSquared };
}


function App() {
  const svgRef = useRef(null);
  const clipId = useRef(`plot-clip-${Math.random().toString(36).slice(2)}`);

  const [data, setData] = useState([]);
  const [selectedId, setSelectedId] = useState(null);

  const [xDomain, setXDomain] = useState(INITIAL_X);
  const [yDomain, setYDomain] = useState(INITIAL_Y);

  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [showRegression, setShowRegression] = useState(true);

  // Compute once per dataset change; reuse for graph and equation.
  const regression = useMemo(() => linearRegression(data), [data]);

  const xScale = d3.scaleLinear()
    .domain(xDomain)
    .range([MARGIN.left, WIDTH - MARGIN.right]);

  const yScale = d3.scaleLinear()
    .domain(yDomain)
    .range([HEIGHT - MARGIN.bottom, MARGIN.top]);

  // --------------------------------------------------
  // LOAD DATA
  // --------------------------------------------------

  async function loadData() {
    setLoading(true);
    setError("");

    try {
      const response = await fetch(
        `${API_URL}/api/points?limit=5000`
      );

      if (!response.ok) {
        throw new Error(`GET failed: ${response.status}`);
      }

      const points = await response.json();

      if (!Array.isArray(points)) {
        throw new Error("Invalid API response");
      }

      setData(points);
      setSelectedId(null);

      const domains = getDomains(points);

      setXDomain(domains.x);
      setYDomain(domains.y);

    } catch (err) {
      console.error(err);
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadData();
  }, []);

  // --------------------------------------------------
  // ADD POINT
  // --------------------------------------------------

  async function addPoint(
    x = xDomain[0] + Math.random() * (xDomain[1] - xDomain[0]),
    y = yDomain[0] + Math.random() * (yDomain[1] - yDomain[0])
  ) {
    if (busy || loading) return;

    setBusy(true);
    setError("");

    try {
      const response = await fetch(`${API_URL}/api/points`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ x, y }),
      });

      if (!response.ok) {
        throw new Error(`POST failed: ${response.status}`);
      }

      const point = await response.json();

      setData((prev) => [...prev, point]);
      setSelectedId(point.id);

    } catch (err) {
      console.error(err);
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  // --------------------------------------------------
  // DELETE POINT
  // --------------------------------------------------

  async function deletePoint(id = selectedId) {
    if (id == null || busy || loading) return;

    setBusy(true);
    setError("");

    try {
      const response = await fetch(
        `${API_URL}/api/points/${encodeURIComponent(id)}`,
        { method: "DELETE" }
      );

      if (!response.ok) {
        throw new Error(`DELETE failed: ${response.status}`);
      }

      setData((prev) =>
        prev.filter((point) => String(point.id) !== String(id))
      );

      setSelectedId((current) =>
        String(current) === String(id) ? null : current
      );

    } catch (err) {
      console.error(err);
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  // --------------------------------------------------
  // CLEAR PLOT (DOES NOT DELETE DATABASE RECORDS)
  // --------------------------------------------------

  function clearPlot() {
    setData([]);
    setSelectedId(null);
    setXDomain([...INITIAL_X]);
    setYDomain([...INITIAL_Y]);
    setError("");
  }

  // --------------------------------------------------
  // ZOOM
  // --------------------------------------------------

  function zoom(factor) {
    const adjust = ([a, b]) => {
      const center = (a + b) / 2;
      const half = ((b - a) * factor) / 2;

      return [center - half, center + half];
    };

    setXDomain((current) => adjust(current));
    setYDomain((current) => adjust(current));
  }

  function resetZoom() {
    const domains = getDomains(data);

    setXDomain(domains.x);
    setYDomain(domains.y);
  }

  // --------------------------------------------------
  // D3 SCATTERPLOT
  // --------------------------------------------------

  useEffect(() => {
    const svg = d3.select(svgRef.current);

    svg.selectAll("*").remove();

    // Clip points to the plotting area
    const defs = svg.append("defs");

    defs.append("clipPath")
      .attr("id", clipId.current)
      .append("rect")
      .attr("x", MARGIN.left)
      .attr("y", MARGIN.top)
      .attr("width", WIDTH - MARGIN.left - MARGIN.right)
      .attr("height", HEIGHT - MARGIN.top - MARGIN.bottom);

    // X axis
    svg.append("g")
      .attr("transform", `translate(0,${HEIGHT - MARGIN.bottom})`)
      .call(
        d3.axisBottom(xScale)
          .ticks(5)
          .tickFormat(d3.format(".1f"))
      );

    // Y axis
    svg.append("g")
      .attr("transform", `translate(${MARGIN.left},0)`)
      .call(
        d3.axisLeft(yScale)
          .ticks(5)
          .tickFormat(d3.format(".1f"))
      );

    // Axis labels
    svg.append("text")
      .attr("x", WIDTH / 2)
      .attr("y", HEIGHT - 5)
      .attr("text-anchor", "middle")
      .text("X");

    svg.append("text")
      .attr("x", 15)
      .attr("y", HEIGHT / 2)
      .attr("text-anchor", "middle")
      .attr("transform", `rotate(-90, 15, ${HEIGHT / 2})`)
      .text("Y");

    // Clickable background
    svg.append("rect")
      .attr("x", MARGIN.left)
      .attr("y", MARGIN.top)
      .attr("width", WIDTH - MARGIN.left - MARGIN.right)
      .attr("height", HEIGHT - MARGIN.top - MARGIN.bottom)
      .attr("fill", "transparent")
      .style("cursor", "crosshair")
      .on("click", (event) => {
        if (busy || loading) return;

        const [px, py] = d3.pointer(event, svgRef.current);

        void addPoint(
          xScale.invert(px),
          yScale.invert(py)
        );
      });

    // Plot group
    const plot = svg.append("g")
      .attr("clip-path", `url(#${clipId.current})`);

    if (showRegression && regression) {
      const { slope, intercept } = regression;

      const x1 = xDomain[0];
      const x2 = xDomain[1];

      const y1 = slope * x1 + intercept;
      const y2 = slope * x2 + intercept;

      plot.append("line")
        .attr("x1", xScale(x1))
        .attr("y1", yScale(y1))
        .attr("x2", xScale(x2))
        .attr("y2", yScale(y2))
        .attr("stroke", "crimson")
        .attr("stroke-width", 2)
        .attr("pointer-events", "none");
    }


    // Tooltip
    const tooltip = svg.append("text")
      .attr("font-size", 14)
      .attr("fill", "black")
      .attr("pointer-events", "none")
      .attr("visibility", "hidden");

    // Draw points
    plot.selectAll("circle")
      .data(data, (d) => d.id)
      .join("circle")
      .attr("cx", (d) => xScale(d.x))
      .attr("cy", (d) => yScale(d.y))
      .attr("r", (d) =>
        String(d.id) === String(selectedId) ? 5 : 2
      )
      .attr("fill", (d) =>
        String(d.id) === String(selectedId)
          ? "orange"
          : "steelblue"
      )
      .attr("opacity", 0.65)
      .attr("stroke", (d) =>
        String(d.id) === String(selectedId)
          ? "black"
          : "none"
      )
      .style("cursor", "pointer")

      .on("mouseover", function (event, d) {
        d3.select(this).attr("r", 5);

        tooltip
          .text(
            `(${Number(d.x).toFixed(1)}, ${Number(d.y).toFixed(1)})`
          )
          .attr("visibility", "visible");

        const textWidth = tooltip.node().getBBox().width;

        tooltip
          .attr(
            "x",
            Math.max(
              0,
              Math.min(xScale(d.x) + 12, WIDTH - textWidth - 5)
            )
          )
          .attr(
            "y",
            Math.max(20, yScale(d.y) - 12)
          );
      })

      .on("mouseout", function (event, d) {
        d3.select(this)
          .attr(
            "r",
            String(d.id) === String(selectedId) ? 5 : 2
          );

        tooltip.attr("visibility", "hidden");
      })

      .on("click", function (event, d) {
        event.stopPropagation();

        setSelectedId(d.id);
        tooltip.attr("visibility", "hidden");
      });

  }, [data, selectedId, xDomain, yDomain, busy, loading, regression, showRegression]);

  // --------------------------------------------------
  // UI
  // --------------------------------------------------

  return (
    <div style={{ textAlign: "center" }}>
      <h2>Interactive Data Visualization</h2>

      <p>{data.length.toLocaleString()} points displayed</p>

      <svg
        ref={svgRef}
        width={WIDTH}
        height={HEIGHT}
        role="img"
        aria-label="Interactive scatterplot"
        style={{ display: "block", margin: "0 auto" }}
      />

      {showRegression && regression && (
        <p style={{ fontSize: 14, color: "crimson", marginTop: 8 }}>
          Regression Line: y = {regression.slope.toFixed(3)}x{" "}
          {regression.intercept >= 0 ? "+" : "−"}{" "}
          {Math.abs(regression.intercept).toFixed(3)}
          <br />
          R² = {regression.rSquared.toFixed(3)}
        </p>
      )}


      <div style={{
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        gap: 12,
        marginTop: 16,
        marginBottom: 16
      }}>
        {/* Data and point controls */}
        <div style={{
          display: "flex",
          justifyContent: "center",
          flexWrap: "wrap",
          gap: 8
        }}>
          <button onClick={loadData} disabled={loading || busy}>
            {loading ? "Loading..." : "Load Data"}
          </button>

          <button
            onClick={clearPlot}
            disabled={loading || busy || data.length === 0}
          >
            Clear Plot
          </button>

          <button
            onClick={() => void addPoint()}
            disabled={busy || loading}
          >
            Add Point
          </button>

          <button
            onClick={() => void deletePoint()}
            disabled={busy || loading || selectedId == null}
          >
            Delete Point
          </button>
        </div>

        {/* Zoom controls */}
        <div style={{
          display: "flex",
          justifyContent: "center",
          gap: 8
        }}>
          <button onClick={() => zoom(0.8)}>Zoom In</button>
          <button onClick={() => zoom(1.25)}>Zoom Out</button>
          <button onClick={resetZoom}>Reset Zoom</button>
        </div>

        {/* Regression control */}
        <div>
          <button onClick={() => setShowRegression(v => !v)}>
            {showRegression ? "Hide Regression Line" : "Show Regression Line"}
          </button>
        </div>
      </div>


      <p style={{ fontSize: 13 }}>
        To add a point, click on the correct location.
        <br />
        To delete a point, first select it, then click on Delete Point.
      </p>

      {error && (
        <p role="alert" style={{ color: "crimson" }}>
          API error: {error}
        </p>
      )}
    </div>
  );
}

export default App;
