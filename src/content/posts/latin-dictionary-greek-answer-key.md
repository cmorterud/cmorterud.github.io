---
title: "Checking a Latin Dictionary Against the Greek New Testament"
date: 2026-12-23T17:00:00-05:00
updated: 2026-12-31T11:05:00-05:00
series: verba
description: "Verba's word popups were built on a Classical Latin dictionary, so Christian Latin came out wrong. We used the Greek New Testament as an answer key to find the mistakes."
---
**In short:** [Verba](https://verbalatin.org/) is a Latin reader that explains any word you tap. Its dictionary was written for Classical Latin, so it misread Christian and medieval Latin. The New Testament was translated from Greek, so we had an AI model use the Greek as an answer key. A trial of 300 words cost $0.75 and found real mistakes.

# The bug

Open Aquinas's *Summa* and tap *persona*. Verba said "the mask".

That is a fine meaning in Cicero's Rome. Aquinas is writing about the three *persons* of the Trinity. Nobody is wearing a mask.

The dictionary under Verba is [Whitaker's Words](https://github.com/mk270/whitakers-words), made for Classical Latin, the Latin of ancient Rome. It gets most words right. Church Latin bends some words, and the popup trusts the first meaning on the list.

Here are a few more, all from [PR 138](https://github.com/cmorterud/verba/pull/138):

| Word | Verba said | Verba says now |
| --- | --- | --- |
| *persona* | the mask | the person |
| *intentio* | the stretch | the intention |
| *consistit* | he stops | he consists |
| *dispositio* | the layout | the arrangement |
| *daemones* | the spirits | the demons |
| *comparatur* | he is being prepared | he is being compared |

*Persona* alone changed in about 2,800 places across six of its forms. [The full list of changes](https://github.com/cmorterud/verba/blob/main/tools/audit/before-after-greek-full.txt) is public.

# One mistake we could see

The first one we found was in the Bible. [James 1:13](https://verbalatin.org/bible/jac/1/) says *Deus intentator malorum est*: God cannot be tempted by evil.

The dictionary had no entry for *intentator*. So the popup guessed it was a command from *intento*, "point (at)". A reader would see God told to point at things. [PR 102](https://github.com/cmorterud/verba/pull/102) added the missing word.

# Using the Greek as an answer key

The Vulgate, the Latin Bible, is a translation. Its New Testament was put into Latin from Greek. So for every Latin verse there is a Greek verse that says the same thing.

Here, *intentator* matches the Greek *apeirastos*, "not tempted". The Greek shows what the Latin word means without anyone arguing about it.

We had that check run for every word in the New Testament ([PR 104](https://github.com/cmorterud/verba/pull/104)):

1. Pair each Latin verse with its Greek verse. The verses are matched by length and order, because the Vulgate splits a few chapters differently.
2. Show an AI model (Claude Sonnet) the Latin verse, the Greek verse and Verba's popup for the word. Ask: is this the right word, and does the first meaning fit?
3. Collect the answers that say no. An AI coding agent then went through them against their verses, and the ones that held up went into the dictionary's corrections file. No Latin teacher has checked them.

The Greek is the [Robinson-Pierpont text](https://github.com/byztxt/byzantine-majority-text), which is free for anyone to use.

# What it found

The first run was a trial: 300 random items, $0.75. It flagged 40, and most were real ([PR 104](https://github.com/cmorterud/verba/pull/104)). Two examples:

* Luke 8:17, *palam*: the popup said "the spade". It means "openly".
* 1 Peter 2:9, *genus*: the popup said "of the knee". It means "race" or "kind".

Then we ran the whole New Testament, about $15. It flagged **799 of 5,669 items**. The ones that held up were fixed in [PR 138](https://github.com/cmorterud/verba/pull/138):

* 93 words added that were missing or read as another word.
* 145 rules that send a word to the right entry.
* 393 meanings changed or put in a better order.
* 17 places where the scan itself had misread the Latin. Those were corrected from the page photos.

# Beyond the New Testament

The same check then ran on the wisdom books, such as Psalms and Proverbs ([PR 149](https://github.com/cmorterud/verba/pull/149)). It used the Septuagint, the ancient Greek Old Testament, in Swete's printed edition. Psalms, Wisdom and Sirach came into Latin from Greek, so the check works the same way.

Job, Proverbs, Ecclesiastes and the Song of Songs were translated from Hebrew. There the Greek is only a second opinion, and the model is told so. The [rest of the Old Testament](https://github.com/cmorterud/verba/pull/180) followed on December 28.

Aquinas wrote in Latin, so there is no Greek to check him against. But the dictionary is shared. Fixing *persona* for the Bible fixed it in the *Summa* too.

The New Testament check alone changed what Verba shows for 4,926 of about 90,000 distinct words. Together they are used 72,000 times across the four texts.

# Three things we learned

* **A cheap check against an independent source beats a better guess.** We did not need a smarter model. We needed a second source that could not make the same mistake.
* **Test the check on a bug you already know.** We ran it on James 1:13 with the old dictionary first. It had to flag *intentator* before we paid for anything bigger.
* **Let the model propose, then check it again.** The model that finds a problem never edits the dictionary. Every change is a line in [a corrections file](https://github.com/cmorterud/verba/blob/main/tools/corrections.json) that anyone can read or undo.

Try tapping a word at [verbalatin.org](https://verbalatin.org/). The source is on [GitHub](https://github.com/cmorterud/verba).
