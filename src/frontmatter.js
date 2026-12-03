// Minimal frontmatter parser: no YAML dependency, no surprises.
// Supports `key: value`, `key: "quoted value"` and `key: [a, b, c]`.

const FENCE = "---";

export function splitFrontmatter(source) {
  const normalized = source.replace(/^\uFEFF/, "").replace(/\r\n/g, "\n");
  if (!normalized.startsWith(FENCE + "\n")) {
    return { data: {}, body: normalized, error: "missing opening frontmatter fence" };
  }

  const end = normalized.indexOf("\n" + FENCE, FENCE.length);
  if (end === -1) {
    return { data: {}, body: normalized, error: "missing closing frontmatter fence" };
  }

  const raw = normalized.slice(FENCE.length + 1, end);
  const body = normalized.slice(end + FENCE.length + 2).replace(/^\n+/, "");
  const data = {};

  for (const line of raw.split("\n")) {
    if (!line.trim() || line.trim().startsWith("#")) continue;
    const match = line.match(/^([A-Za-z][A-Za-z0-9_-]*)\s*:\s*(.*)$/);
    if (!match) return { data, body, error: `cannot parse frontmatter line: ${line.trim()}` };
    const [, key, value] = match;
    data[key] = parseValue(value.trim());
  }

  return { data, body, error: null };
}

function parseValue(value) {
  if (value === "") return "";
  if (value.startsWith("[") && value.endsWith("]")) {
    return value
      .slice(1, -1)
      .split(",")
      .map((entry) => unquote(entry.trim()))
      .filter(Boolean);
  }
  return unquote(value);
}

function unquote(value) {
  const quoted =
    (value.startsWith('"') && value.endsWith('"')) ||
    (value.startsWith("'") && value.endsWith("'"));
  return quoted ? value.slice(1, -1) : value;
}

export function stringifyFrontmatter(data) {
  const lines = [FENCE];
  for (const [key, value] of Object.entries(data)) {
    if (Array.isArray(value)) lines.push(`${key}: [${value.join(", ")}]`);
    else lines.push(`${key}: ${value}`);
  }
  lines.push(FENCE, "");
  return lines.join("\n");
}
