---
title: "Building a Latin Dictionary from OCR of Printed Books"
date: 2026-12-20T09:00:00-05:00
description: "How I built Verba, a free Latin dictionary and Vulgate reader, from OCR of public domain scans: fine-tuning Tesseract, cross-checking two copies, and static pages."
draft: true
---
# Introduction

[Verba](https://verbalatin.org/) is a free Latin dictionary that understands every
form of a word. Look up [*erit*](https://verbalatin.org/word/erit/) and it tells you this is the future tense of *sum*,
"he/she/it will be", and explains in plain English what each part of that means.
It also lets you read the [Latin Vulgate](https://verbalatin.org/bible/ps/22/), Augustine's *Confessions* and Aquinas's
*Summa* one word at a time: tap any word and you get its meaning and its form.

![A Verba word popup for "veritatem": noun, feminine, 3rd declension, accusative singular, from veritas, with its dictionary meaning](/assets/images/verba/verba-word-popup.png "Tapping a word in Verba shows its meaning, its form, and a link to the printed page it came from")

The part I found most interesting to build was not the dictionary. It was where
the texts come from.

# Why OCR Latin texts instead of copying a transcription?

The easy route is to download an existing transcription. I started there, but
every transcription I found had a licence or a provenance problem. One was
share-alike, another had no record of which printed edition it followed, and
modern editors' readings can slip in unnoticed.

So I set a rule: every text must come from a scan of a public domain printed
edition, and the site must say which scan. If an OCR reading and an existing
transcription disagree, the scan wins.

# The OCR pipeline: Tesseract on Hetzenauer's Vulgate

For the Vulgate I chose Hetzenauer's 1914 edition (Pustet, Ratisbon and Rome),
which has clean modern type. The scan comes from the Internet Archive. The
pipeline:

1. **OCR** each page with Tesseract, in parallel shards on GitHub Actions
   (about 1,200 pages for the Vulgate alone).
2. **Fine-tune the model.** The stock Latin model misreads the ligatures æ and
   œ constantly. I labelled lines from pages that I could check and trained a
   Tesseract model on them, which cut the character error rate on held-out
   lines from 2.58% to 1.60%.
3. **Cross-check a second copy.** I OCR'd a second scan of the same edition and
   compared the two word by word. About 94% of words agreed on the raw output;
   the places where they disagree become the review list.
![Two scans of the same page of Augustine's Confessions side by side, one printed in 1837 and one in 1886, with the same line breaks](/assets/images/verba/verba-two-scans-compared.jpg "The same page of the Confessions in two printings. Comparing them line by line shows where OCR went wrong.")

4. **Review the disagreements against the page image.** Each disputed word is
   cropped from the scan and read. Every correction is logged word by word with
   who or what made it, so the final text can be audited.
5. **Parse every word** with the dictionary engine and a grammar check, so a
   misread word that is not Latin shows up as unparsed.

Aquinas follows the same pattern, using the Leonine edition where it is public
domain.

# Building the Latin dictionary website with static pages

The site is static and hosted on GitHub Pages. A build script generates a plain
HTML page for every Bible chapter, Confessions book, Summa question and
common word, about 11,600 pages in all, each with its own title, description and
structured data. The same code that draws the text in the browser draws it at
build time, so a search engine sees the finished page and people get the app as
soon as the script loads.

Each sentence can also be broken down step by step, with its clauses, subject,
verb and object marked:

![Verba's sentence breakdown of a sentence from Aquinas, showing the main clause and a relative clause with colored subject, verb and object](/assets/images/verba/verba-sentence-breakdown.png "Step 2 of a Verba sentence breakdown: the main clause and a relative clause")

Scan images are served from Cloudflare R2, so that tapping a word can show you
the crop of the printed page it came from.

# What I learned about OCR and Latin texts

* A second independent scan is worth more than a better model. Two copies that
  disagree point straight at the errors.
* Log everything. Being able to say why each word reads as it does is the whole
  point of the project.
* Keep large data out of git. The per-word OCR data lives in GitHub Releases,
  pinned by hash.

You can try it at [verbalatin.org](https://verbalatin.org/); the source is on
[GitHub](https://github.com/cmorterud/verba).
