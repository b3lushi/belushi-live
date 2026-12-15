export async function load(url, context, nextLoad) {
  if (url.endsWith(".json")) {
    var fs = await import("node:fs/promises");
    var source = await fs.readFile(new URL(url));
    return { format: "json", shortCircuit: true, source: source };
  }
  return nextLoad(url, context);
}
