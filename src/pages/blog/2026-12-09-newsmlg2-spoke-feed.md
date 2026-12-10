---
layout: ../../layouts/BlogPostLayout.astro
date: 2026-12-09
authors:
  - Secryst team


title: "Secryst: vocalization for unvocalized scripts"
description: "Secryst trains and runs seq2seq transformer models for vocalization and transliteration, with every implementation diffed against the same models in continuous integration."
---

Unvocalized scripts carry their phonemes invisibly: vowels and word boundaries
live in the mind of the reader and do not appear on the page. Their recovery
through grapheme-to-phoneme conversion renders a text searchable and
speakable, and rule tables cease to be sufficient quickly.

Secryst trains and
runs seq2seq transformer models for this conversion. The project ships as a
family of crystals implementing one contract: the Ruby gem, secryst-py on
PyPI, and secryst on npm load the same interscript-ml index, the same IMF v1
model zips, and the same golden sets, and are diffed against each other in
continuous integration, so that a model cannot produce different results in
different languages.

Secryst is developed under the secryst organization, and
the models and sources are published on this site.
