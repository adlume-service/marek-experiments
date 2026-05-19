import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const OUTPUT_PATH = path.join(ROOT, "data", "audit-task-catalog.json");

const SOURCES = [
  {
    path: "/Users/marekdabrowski/Downloads/Task list with weight - clean copy.csv",
    platform: "google_ads",
    cadence: "one_time",
    expected: 117,
  },
  {
    path: "/Users/marekdabrowski/Downloads/Task list with weight - Meta Ads.csv",
    platform: "meta_ads",
    cadence: "one_time",
    expected: 119,
  },
  {
    path: "/Users/marekdabrowski/Downloads/Task list with weight - Recurring.csv",
    platform: "google_ads",
    cadence: "recurring",
    expected: 92,
  },
  {
    path: "/Users/marekdabrowski/Downloads/Task list with weight - Meta Ads - Recurring.csv",
    platform: "meta_ads",
    cadence: "recurring",
    expected: 58,
  },
];

function parseCsv(source) {
  const rows = [];
  let row = [];
  let field = "";
  let quoted = false;

  for (let i = 0; i < source.length; i += 1) {
    const char = source[i];
    const next = source[i + 1];

    if (quoted) {
      if (char === "\"" && next === "\"") {
        field += "\"";
        i += 1;
      } else if (char === "\"") {
        quoted = false;
      } else {
        field += char;
      }
    } else if (char === "\"") {
      quoted = true;
    } else if (char === ",") {
      row.push(field);
      field = "";
    } else if (char === "\n") {
      row.push(field);
      rows.push(row);
      row = [];
      field = "";
    } else if (char !== "\r") {
      field += char;
    }
  }

  if (field.length || row.length) {
    row.push(field);
    rows.push(row);
  }

  return rows;
}

function clean(value) {
  return String(value ?? "").replace(/\s+/g, " ").trim();
}

function slug(value) {
  return clean(value)
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "")
    .slice(0, 80);
}

function normalizeDetectionMode(apiNote, hasApiColumn) {
  const note = clean(apiNote);
  const lower = note.toLowerCase();

  if (hasApiColumn && /^(yes|git|mobile,?|tablet,?|desktop)$/i.test(note)) {
    return {
      detection_mode: "api_assisted",
      manual_review_required: false,
    };
  }

  if (hasApiColumn && lower.startsWith("no")) {
    return {
      detection_mode: "manual_review",
      manual_review_required: true,
    };
  }

  return {
    detection_mode: "manual_review",
    manual_review_required: true,
  };
}

function indexOf(header, name) {
  return header.findIndex((column) => column.toLowerCase() === name.toLowerCase());
}

function cell(row, index) {
  return index >= 0 ? clean(row[index]) : "";
}

function normalizeSource(source) {
  const raw = fs.readFileSync(source.path, "utf8");
  const rows = parseCsv(raw);
  const header = rows[0].map(clean);
  const isMetaOneTime = source.platform === "meta_ads" && source.cadence === "one_time";
  const indexes = {
    title: indexOf(header, isMetaOneTime ? "Task" : "Title"),
    id: indexOf(header, isMetaOneTime ? "ID" : "Task No."),
    category: indexOf(header, "Category"),
    frequency: indexOf(header, "Frequency"),
    points: indexOf(header, "Base points"),
    description: indexOf(header, "Description"),
    importance: indexOf(header, "What’s important"),
    steps: indexOf(header, isMetaOneTime ? "HowToOptimize" : "Steps"),
    fail: indexOf(header, "Fail"),
    done: indexOf(header, "Definition of done"),
    api: header.findIndex((column) => /is available via api/i.test(column)),
  };
  const issues = [];
  const tasks = [];
  let currentCategory = "";

  rows.slice(1).forEach((row, offset) => {
    const line = offset + 2;
    const title = cell(row, indexes.title);
    const sourceId = cell(row, indexes.id);
    const rowCategory = cell(row, indexes.category);

    if (!title) {
      if (rowCategory) currentCategory = rowCategory;
      else if (sourceId && !/^\d+$/.test(sourceId)) currentCategory = sourceId;
      if (/^\d+$/.test(sourceId)) {
        issues.push({
          file: path.basename(source.path),
          line,
          issue: "numeric_id_without_title",
          id: sourceId,
        });
      }
      return;
    }

    const apiNotes = cell(row, indexes.api);
    const detection = normalizeDetectionMode(apiNotes, indexes.api >= 0);
    const category = rowCategory || currentCategory || "Uncategorized";

    tasks.push({
      id: `${source.platform}_${source.cadence}_${slug(sourceId || String(tasks.length + 1))}`,
      platform: source.platform,
      cadence: source.cadence,
      source_file: path.basename(source.path),
      source_line: line,
      source_id: sourceId,
      category,
      frequency: cell(row, indexes.frequency),
      base_points: Number(cell(row, indexes.points)) || null,
      title,
      description: cell(row, indexes.description),
      importance: cell(row, indexes.importance),
      steps: cell(row, indexes.steps),
      fail_condition: cell(row, indexes.fail),
      definition_of_done: cell(row, indexes.done),
      api_notes: apiNotes,
      detection_mode: detection.detection_mode,
      manual_review_required: detection.manual_review_required,
    });
  });

  if (tasks.length !== source.expected) {
    issues.push({
      file: path.basename(source.path),
      issue: "count_mismatch",
      expected: source.expected,
      actual: tasks.length,
    });
  }

  return { tasks, issues };
}

function main() {
  const tasks = [];
  const issues = [];
  const summary = {
    generated_at: "2026-05-15",
    source: "Adloom audit task CSVs from /Users/marekdabrowski/Downloads",
    display_rule: "Only tasks/checks with manual_review_required=true should show Needs manual review in the UI. API-checkable tasks should not show a technical label.",
    expected_counts: {
      google_ads_one_time: 117,
      meta_ads_one_time: 119,
      google_ads_recurring: 92,
      meta_ads_recurring: 58,
      total: 386,
    },
    counts: {},
    source_files: [],
  };

  SOURCES.forEach((source) => {
    const result = normalizeSource(source);
    tasks.push(...result.tasks);
    issues.push(...result.issues);
    const key = `${source.platform}_${source.cadence}`;
    summary.counts[key] = result.tasks.length;
    summary.source_files.push({
      file: path.basename(source.path),
      platform: source.platform,
      cadence: source.cadence,
      expected: source.expected,
      actual: result.tasks.length,
    });
  });

  summary.counts.total = tasks.length;
  summary.data_quality_issues = issues;

  fs.mkdirSync(path.dirname(OUTPUT_PATH), { recursive: true });
  fs.writeFileSync(OUTPUT_PATH, `${JSON.stringify({ summary, tasks }, null, 2)}\n`);
  console.log(JSON.stringify({ counts: summary.counts, issues }, null, 2));
}

main();
