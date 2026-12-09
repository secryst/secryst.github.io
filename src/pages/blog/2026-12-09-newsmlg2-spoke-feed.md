---
layout: ../../layouts/BlogPostLayout.astro
title: Secryst joins the Ribose NewsML-G2 network
date: 2026-12-09
description: www.secryst.org now publishes a blog section and emits a static NewsML-G2 feed at /news-data/newsml.xml.
authors:
  - Secryst team
---

This site now includes a `/blog/` section for project updates and announcements.

Alongside the HTML pages, the site build emits a static, machine-readable NewsML-G2 feed at `/news-data/newsml.xml` and per-article packages under `/news-data/articles/`.

The Ribose network hub ingests this feed at build time and links each item back to its canonical URL on `www.secryst.org`.
