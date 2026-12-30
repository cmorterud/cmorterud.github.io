---
title: "Building a Latin Dictionary from OCR of Printed Books"
date: 2026-12-19T10:20:00-05:00
updated: 2026-12-22T12:00:00-05:00
series: verba
description: "How I built Verba, a free Latin dictionary and Vulgate reader, from OCR of public domain scans: fine-tuning Tesseract, cross-checking two copies, and static pages."
---
**In short:** I built [Verba](https://verbalatin.org/), a free Latin dictionary and reader. Its texts come from OCR (software that reads printed pages) of public domain scans, and I checked every word against two scans of the same book.

# What Verba does

Look up [*erit*](https://verbalatin.org/word/erit/). Verba tells you it is the future tense of *sum*, "he/she/it will be", and explains each part in plain English.

You can also read the [Latin Vulgate](https://verbalatin.org/bible/ps/22/), Augustine's *Confessions* and Aquinas's *Summa*. Tap any word and you get its meaning and its form.

![A Verba word popup for "veritatem": noun, feminine, 3rd declension, accusative singular, from veritas, with its dictionary meaning](/assets/images/verba/verba-word-popup.png "Tapping a word in Verba shows its meaning, its form, and a link to the printed page it came from")

The dictionary was the easy part. The hard part was getting texts I could trust.

# Why not copy an existing transcription?

I tried. Every one I found had a problem:

* One was share-alike, which would have put conditions on the whole site.
* One did not say which printed edition it followed.
* Modern editors' readings can slip into a transcription unnoticed.

So I made one rule: **every text comes from a scan of a public domain printed edition, and the site names that scan.** If the OCR and a transcription disagree, the scan wins.

# How a page becomes text

I used Hetzenauer's 1914 Vulgate (Pustet, Ratisbon and Rome). It has clean modern type, and the scan is on the Internet Archive. The steps:

1. **Read the pages.** Tesseract (an open-source OCR program) reads each page. About 1,200 pages for the Vulgate alone, split across parallel jobs on GitHub Actions.
2. **Teach it Latin better.** The stock Latin model keeps misreading the ligatures æ and œ. I labelled lines from pages I could check and trained a new model. The character error rate on held-out lines fell from **2.58% to 1.60%**.
3. **Compare with a second scan.** I OCR'd another scan of the same edition and compared the two, word by word. About **94% of words matched** on the raw output. The other 6% became my review list.
4. **Check each disagreement by eye.** Verba crops the disputed word from the page image, and I read it. Every fix is logged with who or what made it, so the final text can be audited.
5. **Parse every word.** The dictionary engine and a grammar check try to parse each word. A misread word that is not Latin fails to parse, so it shows up.

![Two scans of the same page of Augustine's Confessions side by side, one printed in 1837 and one in 1886, with the same line breaks](/assets/images/verba/verba-two-scans-compared.jpg "The same page of the Confessions in two printings. Comparing them line by line shows where OCR went wrong.")

Aquinas follows the same steps, using the Leonine edition where it is public domain.

# How the site is built

The site is plain static pages on GitHub Pages. A build script writes one HTML page for every Bible chapter, *Confessions* book, *Summa* question and common word. That is **about 11,600 pages**, each with its own title, description and structured data.

The code that draws the text in your browser also draws it at build time. Search engines get a finished page, and you get the interactive app as soon as the script loads.

Verba can also break a sentence down step by step, marking clauses, subject, verb and object:

![Verba's sentence breakdown of a sentence from Aquinas, showing the main clause and a relative clause with colored subject, verb and object](/assets/images/verba/verba-sentence-breakdown.png "Step 2 of a Verba sentence breakdown: the main clause and a relative clause")

Scan images are served from Cloudflare R2. That is how tapping a word can show the crop of the printed page it came from.

# Three things I learned

* **A second scan beats a better model.** When two copies disagree, the error is right there.
* **Log everything.** Being able to say why a word reads the way it does is the point of the project.
* **Keep big data out of git.** The per-word OCR data lives in GitHub Releases, pinned by hash.

Try it at [verbalatin.org](https://verbalatin.org/). The source is on [GitHub](https://github.com/cmorterud/verba).
