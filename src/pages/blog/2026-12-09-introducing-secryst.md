---
layout: ../../layouts/BlogPostLayout.astro
date: 2026-12-09
authors:
  - Secryst team
title: "Secryst: recovering the pronunciation a script withholds"
description: "Secryst trains and runs byte-level seq2seq transformer models for diacritization, vocalization, and grapheme-to-phoneme conversion, shipped as cross-verified implementations that load the same checksummed model artifacts and are diffed against the same golden sets in continuous integration."
---

Many of the world's writing systems withhold information from their readers
by design. Arabic script writes the consonantal skeleton of a word and
leaves its short vowels to be supplied from context; Hebrew does the same,
and its pointing system appears in dictionaries and scripture but
ordinarily not in running text; Thai and Khmer write syllables whose
pronunciation cannot be read off the letters, and Thai writes nothing that
marks where one word ends and the next begins. The reader recovers the
missing information without noticing, because the reader brings a lifetime
of the language to the page. A program that searches, speaks, indexes, or
translates such text has no lifetime to bring, and the information the
script withheld is exactly the information the program needs.

The consequences reach further than speech. A search index built on the
unvocalized form cannot match the query a user actually speaks; a
text-to-speech system cannot pronounce what it cannot parse; a
transliteration system cannot choose between the two languages a bare
sequence could denote; and a lexicographer assembling a corpus cannot count
occurrences of a word whose written form is ambiguous. Rule tables address
the problem for a while, and every language that has tried them has
discovered the same boundary: the exceptions outnumber the rules, and the
table's maintenance burden grows faster than its coverage.

Secryst trains and runs sequence-to-sequence transformer models that
recover that information. The project names the task three ways, because
the literatures of three language families named it separately: restoring
diacritics to Arabic and Urdu text is diacritization; inserting the vowel
points of Hebrew is vocalization; converting the written form of Thai,
Khmer, Persian, or Urdu into phonemes is grapheme-to-phoneme conversion.
The three names describe one computational shape — characters in, restored
detail out — and Secryst treats them as one task family, trained by one
pipeline, served by one runtime contract.

The worked examples of the project's primer state the problem with
economic precision. The written Arabic sequence قدر is consistent with
several words of the language, among them qadar, "fate", whose short
vowels the page does not show. The written Hebrew sequence ספר is likewise
consistent with several readings, among them sefer, "book", whose vowel
points the unpointed text omits. A model that proposes a reading proposes a
claim about a word, and a reading that contradicts even one written glyph
is not a reading of that word. Recovery of withheld information is
therefore constrained generation: the output must agree with everything the
input states, and may add only what the language licenses.

## Byte-level models, run in process

The models are byte-level sequence-to-sequence transformers of the ByT5
family, which consume the raw bytes of the input text without a
language-specific tokenizer. The choice is deliberate. A subword tokenizer
trained on one language's conventions fails on the names, quotations, and
code-switching that real documents contain, while a byte-level model sees
whatever the document actually holds; a name borrowed from another script
is not a sequence of unknown tokens but a sequence of bytes, and the model
treats it as one. The trained models are exported to the ONNX interchange
format and executed in the runtime that loads them, with no network call in
the inference path: no cloud service, no large language model in the loop,
and no telemetry. A library that vocalizes text runs where its caller runs,
on the caller's data, under the caller's constraints on memory and
precision.

The training discipline follows one rule that the project states as a
principle and enforces in its pipeline: language models are never used as
teachers. The labels that a model learns from are either gold text prepared
by human editors or the deterministic output of rule-based systems, so a
Secryst model distills the record of human agreement about a language
rather than the habits of another machine. The training repositories carry
the datasets and the provenance of each run, and the published models
record their lineage.

## From teacher to published model

Training proceeds from a teacher to a student, and the promotion of a
student to a published model passes a gate. The training pipeline,
implemented in Python with PyTorch and the Hugging Face ecosystem,
fine-tunes ByT5-family teacher models on the prepared corpora and then
trains distilled student models against them. A student whose outputs agree
with its teacher to the recorded tolerance passes the export gate, the
parity record is written into the exported artifact itself, and the model
is published to the project's model zoo, where each entry names its task,
its language, its precision, and its measured quality against the
benchmarks of its language.

The gate matters because the runtime cannot inspect training: a model
artifact arrives as bytes, and the only facts a runtime can check about it
are the facts recorded at export. The parity record inside the artifact is
therefore the link between the training pipeline and the serving runtime,
and the checksum discipline described below closes the loop. A user who
downloads a student model receives, inside the artifact, the recorded
comparison between that student and the teacher it was distilled from, and
can therefore judge the distillation's fidelity from the artifact itself
rather than from a claim in a release note.

The same discipline governs quantization. The index serves models at
several precisions — full float for maximum fidelity, and sixteen-, eight-,
and four-bit quantizations for memory-constrained environments — and each
precision variant is a separate published artifact with its own checksums,
so a runtime that downloads the four-bit variant knows exactly which
weights it received and can record that fact with every document it
vocalizes.

## One contract for every runtime

A vocalization model is useful where text is processed, and text is
processed in many languages and many runtimes. Secryst therefore defines a
runtime contract, the interscript-ml specification, and publishes every
model against it. The contract governs the model artifact format — a zip
archive carrying a metadata document, an ONNX encoder, and an ONNX
decoder, with an optional key-value-cache decoder for faster greedy
decoding — and it governs the behaviors a runtime must implement to load
one. A runtime resolves model identifiers against the published model
index, honoring an environment override for index selection; it verifies
the whole artifact by SHA-256 before first use and re-verifies it on every
cache hit; it checks each ONNX file against its recorded digest; and it
installs atomically, so an interrupted download never leaves a half-written
model in the cache. Models larger than a hosting provider's size limits
are split into parts by the contract's own mechanism, and a runtime
reassembles them under the same checksums.

The contract also fixes the interface between bytes and identifiers: the
tokenizer maps each input byte to its identifier by a stated arithmetic,
with reserved identifiers for padding, end of sequence, and unknown, so
that two runtimes tokenizing the same string cannot disagree about the
tensor they are about to evaluate. The arithmetic is deliberately
non-obvious — the identifier is the byte value offset by three — and it is
stated rather than left to be rediscovered, because a tokenizer whose
mapping is folklore rather than specification is a tokenizer that two
implementations will eventually implement differently. The consequence of
these provisions is the property that makes the ecosystem coherent: any
runtime that conforms to the contract, loading any published artifact,
computes the same output for the same input.

## Cross-implementation parity

The contract is exercised by implementations, and the implementations are
verified against one another. The Ruby gem is the reference runtime; a
Python implementation and a TypeScript implementation load the same
artifacts under the same contract; and the reference repository carries
continuous integration that checks out the Python implementation and diffs
its outputs against the reference on shared golden sets — recorded
input-output pairs, stored in the specification repository as JSON Lines
files, one per model, that any implementation can adopt as its own test
corpus. The TypeScript implementation runs the same discipline against the
same sets. A model cannot produce different results in different languages,
because the pipelines that would permit it are wired to fail.

The golden sets live beside the contract rather than beside any one
implementation, which is a deliberate placement: the sets are the property
of the interface, and a new implementation — in any language, by any
maintainer — inherits a conformance corpus the day it adopts the contract.
The parity discipline also disciplines the artifacts themselves: an export
gate failure, a checksum mismatch, or a golden-set divergence surfaces in
continuous integration as a named comparison against a recorded value,
rather than as a mysterious difference between two systems' behavior in
production.

## The model index

At the time of writing, the live model index carries forty-two published
models across the task family: grapheme-to-phoneme conversion,
diacritization, vocalization, and transliteration, at precisions from
full float through sixteen-bit, eight-bit, and four-bit quantization, with
artifact sizes from roughly 145 megabytes to 2.8 gigabytes. The languages
are those whose scripts motivated the project — Arabic, including
specialist models for news text and for layered vocalization conventions;
Hebrew; Persian; Urdu; Thai; and Khmer — together with multilingual models
that serve several vocalization conventions from one artifact.

The published quality figures are stated against the benchmarks of each
language, and they are stated with their baselines. The Arabic teacher
model measures a windowed diacritic error rate of 2.58 percent on the
SadeedDiac-25 benchmark, with word-final inflection recovered at 1.53
percent error; the best Hebrew model measures 16.44 percent diacritic
error rate, against a 35.6 percent baseline for the comparable pretrained
model; the Persian model measures 1.6 percent character error rate and
77.34 percent accuracy on the SentenceBench homograph benchmark; the Thai
student model measures 2.85 percent phoneme error rate, against a public
baseline of 6.37 percent; the Urdu grapheme-to-phoneme model measures
14.77 percent character error rate, which the project publishes as the
first learned baseline for that task in its knowledge; and the Khmer
transliteration model achieves 59.66 percent exact match. The figures are
recorded per model in the index, and a model's entry links the benchmark
that produced them.

## Relationship to Interscript

Secryst grew out of the Interscript system, the transliteration platform,
and the two projects divide their labor deliberately. Interscript owns the
transliteration maps and engines and owns the runtime contract; Secryst
owns the training pipelines, the model implementations, and this site. The
division is stated in both projects' documentation as a handshake between
equals rather than a hierarchy: the implementations here carry no
dependency on the maps system, and a map that needs a vocalization step
declares the step and dispatches to the runtime that provides it. The
lineage remains visible in the model index, where the Arabic, Persian, and
Urdu model families descend from the Rababa research line that preceded
the project. The division of ownership also sets the maintenance boundary:
a change to the contract is negotiated between the projects as a
specification change, while a change to a model is a training-pipeline
event recorded in the artifact itself, and neither kind of change can
arrive disguised as the other.

## Availability

Secryst is developed in the open under the secryst organization. The Ruby
runtime is published on RubyGems as `secryst`, currently at version 1.1.2
under the BSD 2-Clause license, and installs with `gem install secryst`; a
model is installed by identifier with `secryst install`, with the source
index declared in a `Secrystfile`, and a vocalization is produced by
`secryst translate` against an installed model, entirely locally. The
Python and TypeScript runtimes are distributed through the interscript
packages in their respective registries, into which their earlier
standalone distributions have been consolidated, and the model index, the
golden sets, the contract, and the training pipelines are available in the
organizations' repositories. Every artifact a runtime downloads is
checksummed, re-verified on each use, and recorded in the local cache with
its provenance, so a vocalized document can state which model, at which
version, produced it. The cache lives in the user's own directory by
default, and the specification documents its layout, so an installation can
be audited, migrated, or cleared without knowledge of any implementation's
internals.
