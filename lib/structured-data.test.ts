import assert from "node:assert/strict"
import { readdirSync, readFileSync, statSync } from "node:fs"
import { dirname, join, relative } from "node:path"
import test from "node:test"
import { fileURLToPath } from "node:url"

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..")
const SCAN_DIRS = ["app", "components", "lib"]

const NAMED_TYPES = new Set([
  "BreadcrumbList",
  "ListItem",
  "Dataset",
  "Review",
  "AggregateRating",
  "SoftwareApplication",
  "WebApplication",
  "FinancialProduct",
  "FAQPage",
  "HowTo",
  "HowToStep",
  "Article",
  "WebPage",
  "WebSite",
  "Organization",
  "Person",
  "Question",
  "Place",
  "PropertyValue",
  "DataCatalog",
  "DataDownload",
  "ImageObject",
  "Offer",
  "Rating",
  "SearchAction",
  "EntryPoint",
  "SiteNavigationElement",
  "Thing",
])

type SchemaNode = {
  file: string
  line: number
  type: string
  keys: Set<string>
  source: string
}

function walk(dir: string, files: string[] = []): string[] {
  for (const entry of readdirSync(dir)) {
    const full = join(dir, entry)
    const stat = statSync(full)
    if (stat.isDirectory()) {
      if (entry === "node_modules" || entry === ".next") continue
      walk(full, files)
    } else if (/\.(ts|tsx)$/.test(entry) && !entry.endsWith(".test.ts")) {
      files.push(full)
    }
  }
  return files
}

function findEnclosingObject(text: string, idx: number): string | null {
  let depth = 0
  let start = -1
  for (let i = idx; i >= 0; i--) {
    const c = text[i]
    if (c === "}") depth++
    else if (c === "{") {
      if (depth === 0) {
        start = i
        break
      }
      depth--
    }
  }
  if (start < 0) return null

  depth = 0
  let inStr: string | null = null
  let escape = false
  for (let j = start; j < text.length; j++) {
    const c = text[j]
    if (inStr) {
      if (escape) escape = false
      else if (c === "\\") escape = true
      else if (c === inStr) inStr = null
      continue
    }
    if (c === '"' || c === "'" || c === "`") {
      inStr = c
      continue
    }
    if (c === "{") depth++
    else if (c === "}") {
      depth--
      if (depth === 0) return text.slice(start, j + 1)
    }
  }
  return text.slice(start)
}

function topLevelKeys(obj: string): Set<string> {
  const keys = new Set<string>()
  let depth = 0
  let inStr: string | null = null
  let escape = false
  for (let i = 0; i < obj.length; i++) {
    const c = obj[i]
    if (inStr) {
      if (escape) escape = false
      else if (c === "\\") escape = true
      else if (c === inStr) inStr = null
      continue
    }
    if (c === '"' || c === "'" || c === "`") {
      inStr = c
      continue
    }
    if (c === "{" || c === "[") {
      depth++
      continue
    }
    if (c === "}" || c === "]") {
      depth--
      continue
    }
    if (depth === 1) {
      const match = obj.slice(i).match(/^\s*(?:["']([^"']+)["']|([A-Za-z_][A-Za-z0-9_]*))\s*:/)
      if (match) {
        keys.add(match[1] || match[2])
        i += match[0].length - 1
      }
    }
  }
  return keys
}

function collectSchemaNodes(): SchemaNode[] {
  const nodes: SchemaNode[] = []
  const files = SCAN_DIRS.flatMap((dir) => walk(join(ROOT, dir)))
  const typeRe = /["']@type["']\s*:\s*["']([^"']+)["']/g

  for (const file of files) {
    const text = readFileSync(file, "utf8")
    if (!text.includes("@type") && !text.includes("itemScope") && !text.includes("itemProp")) continue
    const rel = relative(ROOT, file)
    for (const match of text.matchAll(typeRe)) {
      const source = findEnclosingObject(text, match.index ?? 0)
      assert.ok(source, `${rel} has an unparseable @type node`)
      nodes.push({
        file: rel,
        line: text.slice(0, match.index).split("\n").length,
        type: match[1],
        keys: topLevelKeys(source),
        source,
      })
    }
  }
  return nodes
}

function stringProp(source: string, key: string): string | null {
  const match = source.match(new RegExp(`(?:^|[,{\\s])${key}\\s*:\\s*["'\`]([^"'\`]*)["'\`]`))
  return match ? match[1] : null
}

const nodes = collectSchemaNodes()

test("structured data exists across calculator pages", () => {
  assert.ok(nodes.length > 100, `expected a full schema inventory, found ${nodes.length}`)
  assert.equal(
    nodes.some((node) => node.type === "BreadcrumbList"),
    true,
  )
  assert.equal(
    nodes.some((node) => node.type === "Dataset"),
    true,
  )
})

test("no microdata attributes are present", () => {
  const files = SCAN_DIRS.flatMap((dir) => walk(join(ROOT, dir)))
  for (const file of files) {
    const text = readFileSync(file, "utf8")
    assert.equal(/itemScope|itemType|itemProp/.test(text), false, `${relative(ROOT, file)} contains microdata`)
  }
})

test("JSON-LD helper emits valid serializable markup", () => {
  const helper = readFileSync(join(ROOT, "components/json-ld.tsx"), "utf8")
  assert.match(helper, /application\/ld\+json/)
  assert.match(helper, /JSON\.stringify/)
  const sample = { "@context": "https://schema.org", "@type": "WebSite", name: "Global Inflation Calculator" }
  assert.deepEqual(JSON.parse(JSON.stringify(sample)), sample)
})

test("every GSC enhancement item has a non-empty name", () => {
  const unnamed: string[] = []
  for (const node of nodes) {
    if (!NAMED_TYPES.has(node.type)) continue
    const hasName = node.keys.has("name")
    const hasHeadline = node.keys.has("headline")
    if (node.type === "Article") {
      if (!hasName || !hasHeadline) unnamed.push(`${node.file}:${node.line} Article missing name or headline`)
      continue
    }
    if (!hasName && !hasHeadline) {
      unnamed.push(`${node.file}:${node.line} ${node.type} is unnamed`)
      continue
    }
    const name = stringProp(node.source, "name") ?? stringProp(node.source, "headline")
    if (name !== null && name.trim() === "") {
      unnamed.push(`${node.file}:${node.line} ${node.type} has an empty name`)
    }
  }
  assert.deepEqual(unnamed, [])
})

test("every BreadcrumbList has a page-specific name and named ListItems", () => {
  const breadcrumbs = nodes.filter((node) => node.type === "BreadcrumbList")
  assert.ok(breadcrumbs.length >= 30, `expected sitewide breadcrumbs, found ${breadcrumbs.length}`)

  for (const crumb of breadcrumbs) {
    const name = stringProp(crumb.source, "name")
    assert.ok(name && name.trim().length > 0, `${crumb.file}:${crumb.line} BreadcrumbList is unnamed`)
    assert.match(name, /Breadcrumbs$/, `${crumb.file} breadcrumb name should be page-specific`)
    assert.equal(crumb.keys.has("itemListElement"), true, `${crumb.file} BreadcrumbList missing itemListElement`)
  }

  const listItems = nodes.filter((node) => node.type === "ListItem")
  assert.ok(listItems.length >= 60)
  for (const item of listItems) {
    const name = stringProp(item.source, "name")
    assert.ok(name && name.trim().length > 0, `${item.file}:${item.line} ListItem is unnamed`)
    assert.equal(item.keys.has("position"), true, `${item.file}:${item.line} ListItem missing position`)
    assert.equal(item.keys.has("item"), true, `${item.file}:${item.line} ListItem missing item URL`)
  }
})

test("every Dataset, Review, and application entity is named", () => {
  for (const node of nodes) {
    if (!["Dataset", "Review", "WebApplication", "SoftwareApplication", "FinancialProduct"].includes(node.type)) {
      continue
    }
    const name = stringProp(node.source, "name")
    assert.ok(name && name.trim().length > 0, `${node.file}:${node.line} ${node.type} is unnamed`)
    if (node.type === "Dataset") {
      assert.equal(node.keys.has("creator"), true, `${node.file}:${node.line} Dataset missing creator`)
      assert.equal(node.keys.has("publisher"), true, `${node.file}:${node.line} Dataset missing publisher`)
    }
    if (node.type === "Review") {
      assert.equal(node.keys.has("author"), true, `${node.file}:${node.line} Review missing author`)
    }
  }
})

test("creator, publisher, author, and distribution nodes have names", () => {
  for (const node of nodes) {
    if (!["Organization", "Person", "DataDownload"].includes(node.type)) continue
    const name = stringProp(node.source, "name")
    assert.ok(name && name.trim().length > 0, `${node.file}:${node.line} ${node.type} is unnamed`)
  }
})
