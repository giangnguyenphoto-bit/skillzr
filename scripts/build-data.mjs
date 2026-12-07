import fs from "node:fs";
import path from "node:path";

const srcPath =
  process.argv[2] ||
  "C:\\Users\\HP\\.gemini\\antigravity\\brain\\a54058aa-c62b-498e-8329-797d49fbd3f2\\danh_muc_toan_bo_skills.md";
const outPath = path.resolve(
  "C:\\Users\\HP\\.gemini\\antigravity\\scratch\\skills-206-landing\\data\\skills.json"
);

const raw = fs.readFileSync(srcPath, "utf8");
const lines = raw.split(/\r?\n/);

const groups = [];
const skills = [];
let currentGroup = null;
let currentSubgroup = null;

function cleanGroupTitle(title) {
  return title
    .replace(/^Nhóm\s+(\d+):\s*/i, "")
    .replace(/\s*\([^)]*Skill[^)]*\)\s*$/i, "")
    .trim();
}

function cleanSubgroupTitle(title) {
  return title
    .replace(/^\d+\.\d+\.\s*/, "")
    .replace(/\s*\([^)]*Skill[^)]*\)\s*$/i, "")
    .trim();
}

function shortGroupLabel(id, fullName) {
  const map = {
    1: "Dựng & Edit Video",
    2: "Phim ngắn & Manju AI",
    3: "Biên kịch & Chuyển thể",
    4: "Đạo diễn & Storyboard",
    5: "Prompt Video AI",
    6: "Hành động & Võ thuật",
    7: "Tài sản & Khử mùi AI",
    8: "Boring Marketing",
    9: "Google Workspace",
    10: "Hệ thống & Swarm",
    11: "CapCut, Hiệu ứng & 3D",
    12: "Slide thuyết trình",
    13: "Masterplan Agent 3C",
    14: "Thiết kế UI & Unslop",
    15: "Nghiên cứu 30 ngày",
    16: "Marketing Skills",
  };
  return map[id] || fullName;
}

function detectSource(rawCell) {
  if (rawCell.includes("/.gemini/antigravity/builtin/skills/")) {
    return { key: "builtin", label: "Built-in", sublabel: "Antigravity Built-in" };
  }
  if (rawCell.includes("/.gemini/config/plugins/marketing-skills/")) {
    return { key: "plugin", label: "Plugin", sublabel: "Marketing Skills" };
  }
  if (rawCell.includes("/.gemini/config/plugins/boring-marketing/")) {
    return { key: "plugin", label: "Plugin", sublabel: "Boring Marketing" };
  }
  if (rawCell.includes("/.gemini/config/plugins/masterplan-agent/")) {
    return { key: "plugin", label: "Plugin", sublabel: "Masterplan Agent" };
  }
  if (rawCell.includes("/.gemini/config/plugins/last30days/")) {
    return { key: "plugin", label: "Plugin", sublabel: "Last30Days" };
  }
  if (
    rawCell.includes("/.gemini/config/plugins/gdocs/") ||
    rawCell.includes("/.gemini/config/plugins/gdrive/")
  ) {
    return { key: "plugin", label: "Plugin", sublabel: "Google Workspace" };
  }
  return { key: "custom", label: "Custom", sublabel: "Custom Skills" };
}

function extractCommand(name, example, sourceSublabel) {
  const m = example.match(/\/[a-z0-9_:-]+/i);
  if (m) return m[0];
  if (sourceSublabel === "Masterplan Agent") return `/masterplan-agent:${name}`;
  if (sourceSublabel === "Marketing Skills") return `/marketing-skills:${name}`;
  return `/${name}`;
}

function cleanMarkdownInline(text) {
  return text
    .replace(/\*\*([^*]+)\*\*/g, "$1")
    .replace(/\*([^*]+)\*/g, "$1")
    .replace(/`([^`]+)`/g, "$1")
    .trim();
}

for (const line of lines) {
  const gMatch = line.match(/^##\s+(Nhóm\s+(\d+):\s*.+)$/);
  if (gMatch) {
    const id = Number(gMatch[2]);
    const name = cleanGroupTitle(gMatch[1]);
    currentGroup = {
      id,
      code: String(id).padStart(2, "0"),
      name,
      shortName: shortGroupLabel(id, name),
      description: "",
      subgroups: [],
      count: 0,
    };
    currentSubgroup = null;
    groups.push(currentGroup);
    continue;
  }

  const subMatch = line.match(/^###\s+(.+)$/);
  if (subMatch && currentGroup) {
    currentSubgroup = cleanSubgroupTitle(subMatch[1]);
    if (!currentGroup.subgroups.includes(currentSubgroup)) {
      currentGroup.subgroups.push(currentSubgroup);
    }
    continue;
  }

  if (
    currentGroup &&
    !currentGroup.description &&
    line.trim() &&
    !line.startsWith("|") &&
    !line.startsWith("#") &&
    !line.startsWith("---")
  ) {
    currentGroup.description = cleanMarkdownInline(line);
    continue;
  }

  if (currentGroup && line.startsWith("|")) {
    const sentinel = "\u0000PIPE\u0000";
    const safeLine = line.replace(/\\\|/g, sentinel);
    const cols = safeLine
      .split("|")
      .slice(1, -1)
      .map((c) => c.replaceAll(sentinel, "|").trim());

    if (cols.length >= 4 && /^\d+$/.test(cols[0])) {
      const stt = Number(cols[0]);
      const nameCell = cols[1];
      const descCell = cols[2];
      const exampleCell = cols[3];

      const names = [...nameCell.matchAll(/\[([^\]]+)\]\(([^)]+)\)/g)].map((m) => ({
        name: m[1].trim(),
        href: m[2].trim(),
      }));
      const displayName = names.map((n) => n.name).join(" & ") || nameCell;
      const primaryName = names[0]?.name || nameCell;
      const source = detectSource(nameCell);

      const isAutoTrigger = exampleCell.trim().startsWith("*(");
      const cleanExample = exampleCell
        .replace(/^`|`$/g, "")
        .replace(/^"|"$/g, "")
        .replace(/^\*\(|\)\*$/g, "")
        .replace(/^\*|\*$/g, "")
        .trim();

      const command = isAutoTrigger
        ? primaryName
        : extractCommand(primaryName, cleanExample, source.sublabel);

      const cleanDesc = cleanMarkdownInline(descCell);

      skills.push({
        id: stt,
        code: String(stt).padStart(3, "0"),
        name: displayName,
        primaryName,
        command,
        isAutoTrigger,
        groupId: currentGroup.id,
        groupName: currentGroup.name,
        groupShort: currentGroup.shortName,
        subgroup: currentSubgroup,
        sourceKey: source.key,
        sourceLabel: source.label,
        sourceSublabel: source.sublabel,
        description: cleanDesc,
        example: cleanExample,
      });
      currentGroup.count += 1;
    }
  }
}

const sourceCounts = { custom: 0, plugin: 0, builtin: 0 };
const pluginBreakdown = {
  "Marketing Skills": 0,
  "Boring Marketing": 0,
  "Masterplan Agent": 0,
  "Google Workspace": 0,
  Last30Days: 0,
};
for (const s of skills) {
  sourceCounts[s.sourceKey] += 1;
  if (s.sourceKey === "plugin" && pluginBreakdown[s.sourceSublabel] !== undefined) {
    pluginBreakdown[s.sourceSublabel] += 1;
  }
}

const payload = {
  total: skills.length,
  groupCount: groups.length,
  sources: sourceCounts,
  pluginBreakdown,
  groups,
  skills,
};

fs.mkdirSync(path.dirname(outPath), { recursive: true });
fs.writeFileSync(outPath, JSON.stringify(payload, null, 2), "utf8");
const jsOutPath = path.resolve(
  "C:\\Users\\HP\\.gemini\\antigravity\\scratch\\skills-206-landing\\data\\skills-data.js"
);
fs.writeFileSync(
  jsOutPath,
  `// Generated from danh_muc_toan_bo_skills.md — do not edit manually\nwindow.SKILLS_CATALOG = ${JSON.stringify(payload)};\n`,
  "utf8"
);
console.log(
  "Parsed total:",
  payload.total,
  "| groups:",
  payload.groupCount,
  "| sources:",
  JSON.stringify(sourceCounts),
  "| plugins:",
  JSON.stringify(pluginBreakdown)
);
for (const g of groups) {
  console.log(`G${g.code}: ${String(g.count).padStart(2, " ")} — ${g.shortName} (${g.name})`);
}
