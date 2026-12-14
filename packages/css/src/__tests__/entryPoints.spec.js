import { describe, expect, it } from "vitest";
import { access, readFile, readdir } from "fs/promises";
import postcss from "postcss";

import { parseCSSToDictionary } from "./helpers";

/** @param {string} path */
const fromPackage = (path) => new URL(`../../${path}`, import.meta.url);

/** @param {string} path */
const parseFile = async (path) =>
  postcss.parse(await readFile(fromPackage(path), "utf-8"), {
    from: fromPackage(path).pathname,
  });

/**
 * @param {postcss.Root} root
 * @param {string} name
 */
const getAtRules = (root, name) =>
  /** @type {postcss.AtRule[]} */ (
    root.nodes.filter((node) => node.type === "atrule" && node.name === name)
  );

/** @param {postcss.AtRule} rule */
const getImportPath = (rule) =>
  /^url\("\.\/(.+?)"\)/.exec(rule.params)?.[1] ?? rule.params;

describe("Entry points", async () => {
  const { exports } = JSON.parse(
    await readFile(fromPackage("package.json"), "utf-8"),
  );

  it.each([
    ["./main.css", "./src/main.css"],
    ["./tokens.css", "./src/tokens.css"],
    ["./fonts.css", "./src/2-base/fonts.css"],
    ["./primitives.css", "./src/primitives.css"],
  ])("should export %s from an existing file", async (entry, target) => {
    expect(exports[entry]).toBe(target);
    await expect(access(fromPackage(target))).resolves.toBeUndefined();
  });

  it("should keep the wildcard exports", () => {
    expect(exports["./src/*"]).toBe("./src/*");
    expect(exports["./fonts/*"]).toBe("./fonts/*");
    expect(exports["./primitives/*"]).toBe("./src/5-ui-primitives/*");
  });

  describe("primitives.css", async () => {
    const root = await parseFile("src/primitives.css");
    const imports = getAtRules(root, "import").map(getImportPath);

    it("should import every UI primitive, and neither a reset nor base rules nor font faces", async () => {
      const primitives = (await readdir(fromPackage("src/5-ui-primitives")))
        .map((file) => `5-ui-primitives/${file}`)
        .sort();

      expect(primitives.length).toBeGreaterThan(0);
      expect(imports.filter((path) => path.startsWith("5-"))).toStrictEqual(
        primitives,
      );
      expect(imports.filter((path) => /^[24]-/.test(path))).toStrictEqual([]);
    });

    it("should define every custom property its files use", async () => {
      /** @type {Set<string>} */
      const defined = new Set();
      /** @type {Set<string>} */
      const used = new Set();

      for (const path of imports) {
        (await parseFile(`src/${path}`)).walkDecls((decl) => {
          if (decl.prop.startsWith("--")) {
            defined.add(decl.prop);
          }

          for (const [, name] of decl.value.matchAll(/var\(\s*(--[\w-]+)/g)) {
            used.add(name);
          }
        });
      }

      expect(used.size).toBeGreaterThan(0);
      expect([...used].filter((name) => !defined.has(name))).toStrictEqual([]);
    });
  });

  describe("tokens.css", async () => {
    const root = await parseFile("src/tokens.css");
    const imports = getAtRules(root, "import").map(getImportPath);

    it("should import only primitives, theme tokens and font faces", () => {
      expect(imports).toStrictEqual([
        "0-primitives/colors.css",
        "0-primitives/sizes.css",
        "1-theme/theme.css",
        "2-base/fonts.css",
      ]);
    });

    it("should contain nothing but imports and comments", () => {
      const others = root.nodes.filter(
        (node) =>
          node.type !== "comment" &&
          !(node.type === "atrule" && node.name === "import"),
      );

      expect(others).toStrictEqual([]);
    });

    it("should import files that exist and parse cleanly", async () => {
      for (const path of imports) {
        const imported = await parseFile(`src/${path}`);

        expect(imported.nodes.length).toBeGreaterThan(0);
      }
    });
  });

  describe("fonts.css", async () => {
    const root = await parseFile("src/2-base/fonts.css");
    const faces = getAtRules(root, "font-face").map((face) => {
      /** @type {Record<string, string>} */
      const declarations = {};

      face.walkDecls((decl) => {
        declarations[decl.prop] = decl.value;
      });

      return declarations;
    });

    it("should only declare Soehne font faces", () => {
      expect(root.nodes.every((node) => node.type === "atrule")).toBe(true);
      expect(faces.map((face) => face["font-family"])).toStrictEqual([
        "Soehne",
        "Soehne",
        '"Soehne Mono"',
        '"Soehne Mono"',
      ]);
      expect(faces.map((face) => face["font-weight"])).toStrictEqual([
        "400",
        "500",
        "400",
        "500",
      ]);
    });

    it("should point every face at a shipped font file", async () => {
      for (const face of faces) {
        const url = /^url\("(.+?)"\)/.exec(face.src)?.[1];

        expect(url).toBeDefined();
        await expect(
          access(
            new URL(/** @type {string} */ (url), fromPackage("src/2-base/")),
          ),
        ).resolves.toBeUndefined();
      }
    });
  });

  describe("Font weights", async () => {
    const shippedWeights = ["400", "500"];
    const theme = parseCSSToDictionary(
      await readFile(fromPackage("src/1-theme/theme.css"), "utf-8"),
    );

    it("should give headings a weight Soehne ships", () => {
      expect(shippedWeights).toContain(
        theme[":root"]["--text-heading-large-text-weight"],
      );
      expect(shippedWeights).toContain(
        theme[":root"]["--text-heading-small-text-weight"],
      );
    });

    it("should never set a literal weight Soehne does not ship", async () => {
      const files = (await readdir(fromPackage("src"), { recursive: true }))
        .filter((path) => path.endsWith(".css"))
        .sort();
      /** @type {string[]} */
      const offending = [];

      expect(files.length).toBeGreaterThan(0);

      for (const path of files) {
        (await parseFile(`src/${path}`)).walkDecls((decl) => {
          if (
            /(^|-)weight$/.test(decl.prop) &&
            !decl.value.startsWith("var(") &&
            !shippedWeights.includes(decl.value)
          ) {
            offending.push(`${path}: ${decl.prop}: ${decl.value}`);
          }
        });
      }

      expect(offending).toStrictEqual([]);
    });
  });
});
