---
layout: ../../layouts/BlogPostLayout.astro
date: 2026-12-09
authors:
  - Secryst team

title: "Secryst: neural vocalization for scripts"
description: "Seq2seq transformer models for transliteration and vocalization — G2P for scripts that deserve better than rule tables."
---

Secryst trains and runs seq2seq transformer models for grapheme-to-phoneme conversion — vocalization and transliteration for scripts where rule tables stop being enough.

The models are trained on curated data and shipped with their training configuration, so results are reproducible rather than anecdotal. Ruby runs inference; the training pipeline and data live alongside.

Secryst is developed under the [secryst organization](https://github.com/secryst) — models, sources, and the sites that publish them.
