import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { chromium } from "playwright";

const outputDir = path.join(process.cwd(), "references", "generated");
const screenshotDir = path.join(outputDir, "screenshots");

const sites = [
  {
    slug: "chaingpt-labs",
    name: "ChainGPT Labs",
    url: "https://labs.chaingpt.org/index.html#",
  },
  {
    slug: "steven-hanley",
    name: "Steven Hanley",
    url: "https://www.steven-hanley.com/",
  },
];

const viewports = [
  {
    name: "desktop",
    width: 1440,
    height: 1200,
    isMobile: false,
  },
  {
    name: "mobile",
    width: 390,
    height: 844,
    isMobile: true,
  },
];

function asMarkdownTable(rows, columns) {
  const header = `| ${columns.map((column) => column.label).join(" | ")} |`;
  const divider = `| ${columns.map(() => "---").join(" | ")} |`;
  const body = rows.map((row) => {
    return `| ${columns
      .map((column) => String(row[column.key] ?? "").replaceAll("|", "\\|"))
      .join(" | ")} |`;
  });

  return [header, divider, ...body].join("\n");
}

function buildMarkdownReport(results) {
  const lines = [
    "# Website Reference Report",
    "",
    `Generated: ${new Date().toISOString()}`,
    "",
    "These notes are for inspiration only. They intentionally avoid copying source HTML, CSS, JavaScript, or assets.",
    "",
  ];

  for (const result of results) {
    lines.push(`## ${result.name}`, "");
    lines.push(`URL: ${result.url}`, "");

    if (result.error) {
      lines.push(`Capture error: ${result.error}`, "");
      continue;
    }

    lines.push("### Screenshots", "");
    for (const screenshot of result.screenshots) {
      lines.push(`- ${screenshot.viewport}: ${screenshot.file}`);
    }
    lines.push("");

    lines.push("### Basic Shape", "");
    lines.push(`- Title: ${result.structure.title || "Untitled"}`);
    lines.push(`- Body text length: ${result.structure.bodyTextLength}`);
    lines.push(`- Headings: ${result.structure.headings.length}`);
    lines.push(`- Links: ${result.structure.linkCount}`);
    lines.push(`- Images: ${result.structure.imageCount}`);
    lines.push("");

    lines.push("### Navigation Labels", "");
    if (result.structure.navigation.length) {
      for (const item of result.structure.navigation.slice(0, 30)) {
        lines.push(`- ${item}`);
      }
    } else {
      lines.push("- No clear navigation labels detected.");
    }
    lines.push("");

    lines.push("### Heading Outline", "");
    if (result.structure.headings.length) {
      for (const heading of result.structure.headings.slice(0, 50)) {
        const indent = "  ".repeat(Math.max(0, heading.level - 1));
        lines.push(`${indent}- H${heading.level}: ${heading.text}`);
      }
    } else {
      lines.push("- No headings detected.");
    }
    lines.push("");

    lines.push("### Landmark/Section Map", "");
    if (result.structure.sections.length) {
      lines.push(
        asMarkdownTable(result.structure.sections.slice(0, 40), [
          { key: "index", label: "#" },
          { key: "tag", label: "Tag" },
          { key: "label", label: "Label" },
          { key: "linkCount", label: "Links" },
          { key: "imageCount", label: "Images" },
        ]),
      );
    } else {
      lines.push("No landmark sections detected.");
    }
    lines.push("");

    lines.push("### Typography Samples", "");
    if (result.structure.typography.length) {
      lines.push(
        asMarkdownTable(result.structure.typography, [
          { key: "selector", label: "Selector" },
          { key: "fontFamily", label: "Font" },
          { key: "fontSize", label: "Size" },
          { key: "fontWeight", label: "Weight" },
          { key: "lineHeight", label: "Line Height" },
          { key: "letterSpacing", label: "Tracking" },
        ]),
      );
    } else {
      lines.push("No typography samples detected.");
    }
    lines.push("");

    lines.push("### Frequent Colors", "");
    if (result.structure.colors.length) {
      lines.push(
        asMarkdownTable(result.structure.colors.slice(0, 18), [
          { key: "color", label: "Color" },
          { key: "uses", label: "Uses" },
        ]),
      );
    } else {
      lines.push("No color samples detected.");
    }
    lines.push("");

    lines.push("### Design Takeaways", "");
    for (const takeaway of result.takeaways) {
      lines.push(`- ${takeaway}`);
    }
    lines.push("");
  }

  return `${lines.join("\n")}\n`;
}

function inferTakeaways(structure) {
  const takeaways = [];
  const h1Typography = structure.typography.find((item) => item.selector === "h1");
  const h1FontSize = Number.parseFloat(h1Typography?.fontSize || "0");
  const navCount = structure.navigation.length;

  if (h1FontSize >= 80) {
    takeaways.push("Uses oversized repeated hero messaging, which can make the first viewport feel kinetic and emphatic.");
  } else {
    takeaways.push("Uses restrained typography and lets ordering, spacing, and interaction do the identity work.");
  }

  if (structure.bodyTextLength > 5000 || structure.headings.length > 30 || structure.imageCount > 100) {
    takeaways.push("Long landing-page rhythm: many distinct content bands, repeated proof points, and dense partner/project areas.");
  } else {
    takeaways.push("Compact site rhythm: a small number of sections with high editorial control.");
  }

  if (navCount > 5) {
    takeaways.push("Navigation is section-driven and supports scrolling through a large page.");
  } else {
    takeaways.push("Navigation is minimal, which keeps attention on work, contact, and personal positioning.");
  }

  if (structure.imageCount > structure.linkCount) {
    takeaways.push("Visual assets carry much of the page identity; any inspired version should use original images or generated assets.");
  } else {
    takeaways.push("Text hierarchy and spacing appear to do more of the identity work than imagery.");
  }

  return takeaways;
}

async function captureSite(browser, site) {
  const result = {
    ...site,
    screenshots: [],
    structure: null,
    takeaways: [],
    error: null,
  };

  let desktopPage;

  try {
    for (const viewport of viewports) {
      const context = await browser.newContext({
        viewport: {
          width: viewport.width,
          height: viewport.height,
        },
        isMobile: viewport.isMobile,
        deviceScaleFactor: 1,
        reducedMotion: "reduce",
      });

      const page = await context.newPage();
      await page.goto(site.url, {
        waitUntil: "domcontentloaded",
        timeout: 60000,
      });
      await page.waitForLoadState("networkidle", { timeout: 10000 }).catch(() => {});
      await page.waitForTimeout(2500);

      const screenshotFile = `${site.slug}-${viewport.name}.png`;
      await page.screenshot({
        path: path.join(screenshotDir, screenshotFile),
        fullPage: true,
        animations: "disabled",
      });

      result.screenshots.push({
        viewport: viewport.name,
        file: `screenshots/${screenshotFile}`,
      });

      if (viewport.name === "desktop") {
        desktopPage = page;
      } else {
        await context.close();
      }
    }

    result.structure = await extractStructure(desktopPage);
    result.takeaways = inferTakeaways(result.structure);
  } catch (error) {
    result.error = error instanceof Error ? error.message : String(error);
  } finally {
    if (desktopPage) {
      await desktopPage.context().close();
    }
  }

  return result;
}

async function extractStructure(page) {
  return page.evaluate(() => {
    const normalizeText = (value) =>
      value
        .replace(/[\u2018\u2019]/g, "'")
        .replace(/[\u201C\u201D]/g, '"')
        .replace(/[\u2013\u2014]/g, "-")
        .replace(/\u00a0/g, " ")
        .replace(/[\u200e\u200f\u202a-\u202e\u2066-\u2069]/g, "");
    const clean = (value) => normalizeText(value).replace(/\s+/g, " ").trim();
    const truncate = (value, max = 90) => {
      const text = clean(value || "");
      return text.length > max ? `${text.slice(0, max - 1)}...` : text;
    };
    const isVisible = (element) => {
      const style = window.getComputedStyle(element);
      const rect = element.getBoundingClientRect();
      return (
        style.visibility !== "hidden" &&
        style.display !== "none" &&
        rect.width > 0 &&
        rect.height > 0
      );
    };
    const colorCounts = new Map();
    const addColor = (value) => {
      if (!value || value === "transparent" || value === "rgba(0, 0, 0, 0)") {
        return;
      }
      colorCounts.set(value, (colorCounts.get(value) || 0) + 1);
    };

    const visibleElements = Array.from(document.querySelectorAll("body *")).filter(isVisible);

    for (const element of visibleElements.slice(0, 2500)) {
      const style = window.getComputedStyle(element);
      addColor(style.color);
      addColor(style.backgroundColor);
      addColor(style.borderTopColor);
    }

    const headings = Array.from(document.querySelectorAll("h1, h2, h3, h4, h5, h6"))
      .filter(isVisible)
      .map((heading) => ({
        level: Number(heading.tagName.slice(1)),
        text: truncate(heading.textContent, 120),
      }))
      .filter((heading) => heading.text);

    const navigation = Array.from(document.querySelectorAll("nav a, header a"))
      .filter(isVisible)
      .map((link) => truncate(link.textContent, 60))
      .filter(Boolean)
      .filter((value, index, list) => list.indexOf(value) === index);

    const sectionElements = Array.from(
      document.querySelectorAll("header, nav, main, section, article, aside, footer"),
    ).filter(isVisible);

    const sections = sectionElements.map((section, index) => {
      const heading = section.querySelector("h1, h2, h3, h4, h5, h6");
      const aria = section.getAttribute("aria-label");
      const id = section.id ? `#${section.id}` : "";
      const className = Array.from(section.classList || []).slice(0, 3).join(".");
      const fallback = truncate(section.textContent, 72);
      const label = truncate(
        heading?.textContent || aria || id || (className ? `.${className}` : fallback),
        80,
      );

      return {
        index: index + 1,
        tag: section.tagName.toLowerCase(),
        label,
        linkCount: section.querySelectorAll("a").length,
        imageCount: section.querySelectorAll("img, picture, video, canvas, svg").length,
      };
    });

    const typographySelectors = ["body", "h1", "h2", "h3", "p", "a", "button"];
    const typography = typographySelectors
      .map((selector) => {
        const element = Array.from(document.querySelectorAll(selector)).find((candidate) => {
          if (!isVisible(candidate)) {
            return false;
          }
          return Number.parseFloat(window.getComputedStyle(candidate).fontSize) > 0;
        });
        if (!element || !isVisible(element)) {
          return null;
        }
        const style = window.getComputedStyle(element);
        return {
          selector,
          fontFamily: style.fontFamily.split(",").slice(0, 2).join(", "),
          fontSize: style.fontSize,
          fontWeight: style.fontWeight,
          lineHeight: style.lineHeight,
          letterSpacing: style.letterSpacing,
        };
      })
      .filter(Boolean);

    const colors = Array.from(colorCounts.entries())
      .sort((a, b) => b[1] - a[1])
      .map(([color, uses]) => ({ color, uses }));

    return {
      title: document.title,
      bodyTextLength: clean(document.body.innerText || "").length,
      headings,
      navigation,
      sections,
      typography,
      colors,
      linkCount: document.querySelectorAll("a").length,
      imageCount: document.querySelectorAll("img, picture, video, canvas, svg").length,
    };
  });
}

await mkdir(screenshotDir, { recursive: true });

const browser = await chromium.launch();
const results = [];

try {
  for (const site of sites) {
    console.log(`Capturing ${site.name}...`);
    results.push(await captureSite(browser, site));
  }
} finally {
  await browser.close();
}

await writeFile(
  path.join(outputDir, "site-structures.json"),
  `${JSON.stringify(results, null, 2)}\n`,
);
await writeFile(path.join(outputDir, "site-reference-report.md"), buildMarkdownReport(results));

console.log(`Wrote reference captures to ${path.relative(process.cwd(), outputDir)}`);
