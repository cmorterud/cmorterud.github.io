---
title: "Building a Game Behind Its Own Website"
date: 2026-12-30T10:00:00-05:00
description: "Bellum Magnum builds the battle in a hidden frame while you read its website, so Play mostly just shows it. How it stays out of your way, and what happens when it breaks."
series: bellum-magnum
---

**In short:** [Bellum Magnum](https://bellummagnum.com) is a First World War shooter that runs in the browser. Its battle takes seconds to build. So while you read the website, the game builds the battle you would pick, hidden behind the page. When you press Play, it only shows what is already there. If anything goes wrong, Play does what it always did.

# The problem

When you press Play, a browser game has work to do. It draws textures, compiles shaders (small programs for the graphics card) and lays out the map. On a slow machine that is a wait of several seconds.

Meanwhile, the visitor is sitting on a web page, reading. That time is free. The idea was to use it.

# The idea

The game page is a normal web page. So the website opens it in a hidden frame (an `iframe`), pointed at the battle Play would open. The hidden battle builds itself and then waits. It does not start.

Press Play and the website shows the frame and tells it to go. Nothing is loaded in that moment, because it is already loaded. This is [PR 1211](https://github.com/cmorterud/bellum-magnum/pull/1211).

Three rules keep it polite:

* **It stays silent.** Until you press Play, the hidden battle stores nothing, sends nothing and plays no sound. A reader is never counted as a player.
* **It waits for you to move.** It starts after your first mouse move, scroll or key press, and only once the textures are drawn. Starting sooner would only slow both down.
* **It follows your choices.** Pick another map and the old battle is thrown away. The new one starts after the choice has stood for 1.5 seconds, so clicking through five maps builds one battle, not five.

Weak computers skip it. A phone, a machine with fewer than 4 cores, under 4 GB of memory, or a connection set to save data waits for Play and loads the battle the usual way.

# Keeping the page smooth while you read

The hidden battle must not make the website stutter. Two things do the work.

**Small slices.** The battle's build is a list of small steps, so it can stop between any two. While it runs behind a page someone reads, each slice is capped at 10 ms and runs only in moments the browser has to spare. Once you press Play the cap goes away and the rest runs at full speed. [PR 1210](https://github.com/cmorterud/bellum-magnum/pull/1210) cut the remaining long jobs into steps like that.

**Four shaders at a time.** A graphics driver only finishes a shader when it is first used to draw. Drawing all of them in one frame held the website up for **1.5 seconds** on a computer's first visit. Now four join in per frame. In a test with software drawing, the longest pause fell from **5.2 seconds** to about **0.3 to 0.5 seconds**. That test ran in a container, not on a player's computer.

# What it buys

The time from pressing Play to the start button, on one test machine, after a first visit:

| Time spent reading | Railhead | Spring Offensive |
| --- | --- | --- |
| 2.5 s | 6.1 s | 11.3 s (without this: 10.7 to 11.2) |
| 6 s | 2.4 s (without: 3.3 to 4.6) | 9.5 s (without: 7.7 to 9.7) |
| 12 s | no wait | 6.2 s (without: 7.4) |

It is not a win at every point. Press Play too early and the hidden battle is half built, so you wait about as long as before, or a little longer. Spring Offensive is the biggest map, and it needs more reading time before it pays off.

These timings are from before the shaders were split into groups of four. I have not re-measured them since.

# The rule that matters most: Play must never break

A head start is only worth having if it cannot cost you the game. So the rule I wrote down is: **whatever happens to the hidden battle, Play still opens one.**

Any error in the hidden page, a lost graphics context, a changed setting or a different pick throws the frame away. Play then opens the battle the old way.

The first version missed one case. If the hidden page never loaded at all (a dropped connection, or an extension that blocks frames), the frame held the browser's own error page. That page belongs to another site, and merely asking it for the battle throws an error. Play did nothing. [PR 1220](https://github.com/cmorterud/bellum-magnum/pull/1220) moved that question inside the error handling, so a failure there drops the frame like any other.

A check, `tools/ahead-check.mjs`, now presses Play in each state a visitor can reach: ready, half built, not started, after picking another map, after an error, with the files unreachable, and with the frame's page blocked. After each, the battle must run. It also tries refresh, back, and leaving the battle. It runs before every release.

# A related bug: old tabs

Releases keep the previous release's files for a day. A tab left open longer asked for files that were gone, and Play said the game's files did not arrive. [PR 1222](https://github.com/cmorterud/bellum-magnum/pull/1222) makes the page ask the site for a newer page and open your chosen battle there. It tries at most twice, so a stale cache cannot send anyone in circles.

# What I would take from this

* Background work must stop the moment the reader needs the page. Otherwise the head start costs more than it saves.
* Keep the old slow path working and simple. The fast path can then fail without anyone noticing.
* A graphics driver's pause is not yours to control. Measure it, then split the work so each piece is short.

You can try it at [bellummagnum.com](https://bellummagnum.com): pick a map, read for a few seconds, then press Play.
