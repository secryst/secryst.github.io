import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { validateOutput } from "newsmlg2";

const POSTS_DIR = "src/pages/blog";
const OUT_DIR = "dist/news-data";
const BASE_URL = "https://www.secryst.org";
const DATED_POST_RE = /^(\d{4}-\d{2}-\d{2})-(.+)\.(md|adoc)$/;

function walkFiles(dir) {
  const results = [];
  for (const entry of readdirSync(dir).sort()) {
    const full = join(dir, entry);
    if (statSync(full).isDirectory()) {
      results.push(...walkFiles(full));
    } else {
      results.push(full);
    }
  }
  return results;
}

function getDatedPosts() {
  return readdirSync(POSTS_DIR)
    .filter((name) => DATED_POST_RE.test(name))
    .sort()
    .map((name) => {
      const [, date, slug] = name.match(DATED_POST_RE);
      return { name, id: `${date}-${slug}` };
    });
}

describe("NewsML-G2 spoke emission", () => {
  it("builds the site and emits a valid, deterministic NewsML-G2 feed", () => {
    execFileSync("npm", ["run", "build"], { stdio: "inherit" });

    // 1. validateOutput returns []
    assert.deepStrictEqual(validateOutput(OUT_DIR), []);

    // 2. One article package per dated post, and one NewsItem per post in newsml.xml
    const posts = getDatedPosts();
    assert.ok(posts.length >= 1, "expected at least one dated post in src/pages/blog");

    const articlesDir = join(OUT_DIR, "articles");
    const emittedPackages = readdirSync(articlesDir).sort();
    assert.deepStrictEqual(
      emittedPackages,
      posts.map((p) => p.id),
    );

    for (const post of posts) {
      assert.ok(existsSync(join(articlesDir, post.id, "newsml.xml")));
      assert.ok(existsSync(join(articlesDir, post.id, "body.md")));
    }

    const feedXml = readFileSync(join(OUT_DIR, "newsml.xml"), "utf8");
    const newsItems = feedXml.match(/<newsItem\b/g) ?? [];
    assert.strictEqual(newsItems.length, posts.length);

    // 3. Every canonical equals https://www.secryst.org/blog/<date>-<slug>/
    //    (the page's final URL, trailing slash included) and the matching
    //    page dist/blog/<date>-<slug>/index.html exists
    const canonicals = [...feedXml.matchAll(/<link\s+rel="irel:canonical"\s+href="([^"]+)"/g)].map(
      (m) => m[1],
    );
    const expectedCanonicals = posts.map((p) => `${BASE_URL}/blog/${p.id}/`);
    assert.deepStrictEqual(canonicals.slice().sort(), expectedCanonicals.slice().sort());

    for (const post of posts) {
      assert.ok(
        existsSync(join("dist", "blog", post.id, "index.html")),
        `missing built page dist/blog/${post.id}/index.html`,
      );
    }

    // 4. Listing page /blog is built and links every post
    const listingPath = join("dist", "blog", "index.html");
    assert.ok(existsSync(listingPath), "missing built listing page dist/blog/index.html");
    const listingHtml = readFileSync(listingPath, "utf8");
    for (const post of posts) {
      assert.ok(
        listingHtml.includes(`/blog/${post.id}/`),
        `listing page does not link /blog/${post.id}/`,
      );
    }

    // 5. Issue #11 acceptance criteria:
    //    a) Internal network-membership post is gone from site and feed
    assert.ok(
      !posts.some((p) => p.id.includes("spoke-feed")),
      "internal spoke-feed post must not exist in src/pages/blog",
    );
    assert.ok(!feedXml.includes("spoke-feed"), "internal spoke-feed post must not appear in feed");
    assert.ok(!listingHtml.includes("spoke-feed"), "internal spoke-feed post must not appear in /blog");

    //    b) Feed's headline item is the product launch post
    assert.ok(
      feedXml.includes('<link rel="irel:canonical" href="https://www.secryst.org/blog/2026-12-09-introducing-secryst/"/>'),
      "expected product launch post canonical link in feed",
    );
    assert.ok(
      feedXml.includes("<headline>Secryst: recovering the pronunciation a script withholds</headline>"),
      "expected product launch headline in feed",
    );

    //    c) /blog listing and launch post page show real product content
    assert.ok(
      listingHtml.includes("Secryst: recovering the pronunciation a script withholds"),
      "expected product launch title on /blog",
    );
    const launchPageHtml = readFileSync(
      join("dist", "blog", "2026-12-09-introducing-secryst", "index.html"),
      "utf8",
    );
    assert.ok(
      launchPageHtml.includes("gem install secryst"),
      "expected availability / installation details in built launch post",
    );

    // 6. Re-emitting produces byte-identical output (determinism)
    const beforeFiles = walkFiles(OUT_DIR);
    const beforeBytes = new Map(beforeFiles.map((f) => [f, readFileSync(f)]));

    execFileSync("node", ["scripts/emit-newsml.mjs"], { stdio: "inherit" });

    const afterFiles = walkFiles(OUT_DIR);
    assert.deepStrictEqual(afterFiles, beforeFiles);
    for (const f of afterFiles) {
      assert.strictEqual(
        Buffer.compare(beforeBytes.get(f), readFileSync(f)),
        0,
        `non-deterministic output in ${f}`,
      );
    }
  });
});
