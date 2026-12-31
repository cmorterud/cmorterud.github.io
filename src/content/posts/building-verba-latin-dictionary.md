---
title: "Building a Latin Dictionary from OCR of Printed Books"
date: 2026-12-19T10:20:00-05:00
updated: 2026-12-31T11:05:00-05:00
series: verba
description: "How we built Verba, a free Latin dictionary and Vulgate reader, from OCR of public domain scans: fine-tuning Tesseract, cross-checking two copies, and static pages."
---
**In short:** We built [Verba](https://verbalatin.org/), a free Latin dictionary and reader. Its texts come from scans of old printed books that are out of copyright. OCR (software that reads printed pages) typed them out, a second scan showed where it went wrong, and AI models did most of the checking against the page.

# What Verba does

Look up [*erit*](https://verbalatin.org/word/erit/). Verba tells you it is the future tense of *sum*, "he/she/it will be", and explains each part in plain English.

You can also read the [Vulgate](https://verbalatin.org/bible/ps/22/) (the Latin Bible), Augustine's *Confessions* and Aquinas's *Summa*. Tap any word and you get its meaning and its form.

![A Verba word popup for "veritatem": noun, feminine, 3rd declension, accusative singular, from veritas, with its dictionary meaning](/assets/images/verba/verba-word-popup.png "Tapping a word in Verba shows its meaning, its form, and a link to the printed page it came from")

The dictionary was the easy part. The hard part was getting texts we could trust.

# Why not copy an existing transcription?

We tried. Every one we found had a problem:

* One was [share-alike](https://creativecommons.org/licenses/by-sa/4.0/): anything built on it has to carry the same license ([PR 17](https://github.com/cmorterud/verba/pull/17) replaced it).
* One did not say which printed edition it followed.
* Modern editors' readings can slip into a transcription unnoticed.

So we made one rule: **every text comes from a scan of a printed edition that is out of copyright, and the site [names that scan](https://verbalatin.org/public-domain/).** If the OCR and a transcription disagree, the scan wins.

# How a page becomes text

Take the Bible. We used an edition by Michael Hetzenauer, printed in 1914. It has clean modern type, and [the scan is on the Internet Archive](https://archive.org/details/bibliasacravulga00helzuoft), a free online library. The steps:

1. **Read the pages.** [Tesseract](https://github.com/tesseract-ocr/tesseract), a free OCR program, reads each page. The Bible alone is about 1,200 pages, so 24 machines on GitHub shared the work ([PR 5](https://github.com/cmorterud/verba/pull/5)).
2. **Teach it Latin better.** Tesseract's own Latin model keeps misreading the joined letters æ and œ. So we trained a new one, twice, on printed lines whose words were already known. On lines it had never seen, it got **5.41%** of letters wrong to begin with, then **2.58%**, then **1.60%** ([PR 6](https://github.com/cmorterud/verba/pull/6), [PR 24](https://github.com/cmorterud/verba/pull/24)).
3. **Compare with a second scan.** We ran OCR on [another copy of the same edition](https://archive.org/details/biblia_sacra_vulgatae_etitionis_1914) and compared the two, word by word. About **94% of words matched**. The rest became the review list ([PR 8](https://github.com/cmorterud/verba/pull/8)).
4. **Look at the page again.** For the likeliest mistakes, the disputed word is cut out of the page photo and read again. AI models did nearly all of this reading, and we settled a few hard cases ([PR 18](https://github.com/cmorterud/verba/pull/18)). Every fix is logged with who or what made it, so anyone can check it.
5. **Look every word up.** Verba's dictionary tries to explain each word. A misread word that is not Latin has no entry, so it shows up.

![Two scans of the same page of Augustine's Confessions side by side, one printed in 1837 and one in 1886, with the same line breaks](/assets/images/verba/verba-two-scans-compared.jpg "The same page of the Confessions in two printings. Comparing them line by line shows where OCR went wrong.")

Aquinas follows much the same steps, from the volumes of the Leonine edition (the one Pope Leo XIII ordered) that are out of copyright ([PR 25](https://github.com/cmorterud/verba/pull/25), [PR 30](https://github.com/cmorterud/verba/pull/30)).

Some mistakes remain. [Where Verba's texts come from](https://github.com/cmorterud/verba/blob/main/PROVENANCE.md) says how well each text was checked, and by whom.

# How the site is built

The site is plain files on GitHub Pages, GitHub's free web hosting. There is no server program behind it. A script writes one page for every Bible chapter, *Confessions* book, *Summa* question and common word ([PR 23](https://github.com/cmorterud/verba/pull/23)). That is **about 12,000 pages**, each with its own title and description.

The code that draws the text in your browser also draws it at build time. Search engines get a finished page, and you get the interactive app as soon as the script loads.

Verba can also break a sentence down step by step, showing who does what ([PR 45](https://github.com/cmorterud/verba/pull/45)):

![Verba's sentence breakdown of a sentence from Aquinas, showing the main clause and a relative clause with colored subject, verb and object](/assets/images/verba/verba-sentence-breakdown.png "Step 2 of a Verba sentence breakdown: the main clause and a relative clause")

The page photos are kept in [Cloudflare R2](https://developers.cloudflare.com/r2/), a file store ([PR 4](https://github.com/cmorterud/verba/pull/4), [PR 9](https://github.com/cmorterud/verba/pull/9)). That is how tapping a word can show the crop of the printed page it came from.

# Three things we learned

* **A second scan beats a better model.** When two copies disagree, the error is right there.
* **Log everything.** Being able to say why a word reads the way it does is the point of the project.
* **Keep big data out of git.** Git keeps every old version of a file, so big files pile up. The data about every scanned word lives in GitHub Releases instead ([PR 16](https://github.com/cmorterud/verba/pull/16)).

Try it at [verbalatin.org](https://verbalatin.org/). The source is on [GitHub](https://github.com/cmorterud/verba).
