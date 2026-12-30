---
title: "Checking a Latin Dictionary Against the Greek New Testament"
date: 2026-12-23T17:00:00-05:00
series: verba
description: "Verba's word popups were built on a Classical Latin dictionary, so Christian Latin came out wrong. I used the Greek New Testament as an answer key to find the mistakes."
---
**In short:** [Verba](https://verbalatin.org/) is a Latin reader that explains any word you tap. Its dictionary was written for Classical Latin, so it misread Christian and medieval Latin. The New Testament was translated from Greek, so I used the Greek as an answer key. A trial of 300 words cost $0.75 and found real mistakes.

# The bug

Open Aquinas's *Summa* and tap *persona*. Verba said "the mask".

That is a fine meaning in Cicero's Rome. Aquinas is writing about the three *persons* of the Trinity. Nobody is wearing a mask.

The dictionary under Verba is Whitaker's Words, made for Classical Latin. It gets most words right. Church Latin bends some words, and the popup trusts the first meaning on the list.

Here are a few more, from the changes I made:

| Word | Verba said | Verba says now |
| --- | --- | --- |
| *persona* | the mask | the person |
| *intentio* | the stretch | the intention |
| *consistit* | he stops | he consists |
| *dispositio* | the layout | the arrangement |
| *daemones* | the spirits | the demons |
| *comparatur* | he is being prepared | he is being compared |

*Persona* alone changed in about 2,400 places across four of its forms.

# One mistake I could see

The first one I found was in the Bible. James 1:13 says *Deus intentator malorum est*: God cannot be tempted by evil.

The dictionary had no entry for *intentator*. So the popup guessed it was a command from *intento*, "point (at)". A reader would see God told to point at things.

# Using the Greek as an answer key

The Vulgate is a translation. The New Testament was put into Latin from Greek. So for every Latin verse there is a Greek verse that says the same thing.

Here, *intentator* matches the Greek *apeirastos*, "not tempted". The Greek shows what the Latin word means without anyone arguing about it.

I did that check for every word in the New Testament:

1. Pair each Latin verse with its Greek verse. The verses are matched by length and order, because the Vulgate splits a few chapters differently.
2. Show the model the Latin verse, the Greek verse and Verba's popup for the word. For five word forms at a time, ask: is this the right word, and does the first meaning fit?
3. Collect the answers that say no. I read those and fixed them by hand. The model proposes; it never edits the dictionary.

The Greek is the Robinson-Pierpont Byzantine text, which is public domain.

# What it found

The first run was a trial: 300 random words, $0.75. It flagged 40. Nearly all were real. Two examples:

* Luke 8:17, *palam*: the popup said "the spade". It means "openly".
* 1 Peter 2:9, *genus*: the popup said "of the knee". It means "race" or "kind".

Then I ran the whole New Testament, about $15. It flagged **799 of 5,669 items**. The fixes were:

* Missing words, which I added.
* Words read as the wrong word, which now point at the right one.
* Wrong first meanings, which I reordered.
* 17 places where the scan itself had misread the Latin. I corrected those from the page images.

# Beyond the New Testament

The same check ran on the wisdom books against Swete's Septuagint, a Greek Old Testament from the 1900s. Psalms, Wisdom and Sirach were translated from Greek, so the check works the same way.

Job, Proverbs, Ecclesiastes and the Song of Songs were translated from Hebrew. The Greek is only a second witness there, so the prompt says so.

Aquinas wrote in Latin, so there is no Greek to check him against. But the dictionary is shared. Fixing *persona* for the Bible fixed it in the *Summa* too.

In total, 4,926 of about 90,000 distinct words changed their meaning. Together they are used 72,000 times across the four texts.

# Three things I learned

* **A cheap check against an independent source beats a better guess.** I did not need a smarter model. I needed a second source that could not make the same mistake.
* **Test the check on a bug you already know.** I ran it on James 1:13 with the old dictionary first. It had to flag *intentator* before I paid for anything bigger.
* **Let the model propose and a person decide.** Every change is a line in a corrections file, with a reason.

Try tapping a word at [verbalatin.org](https://verbalatin.org/). The source is on [GitHub](https://github.com/cmorterud/verba).
