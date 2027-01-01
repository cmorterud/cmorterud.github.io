---
title: "Two weeks of cutting lag and jitter from Bellum Magnum's co-op"
date: 2026-12-13T17:00:00-05:00
updated: 2026-12-31T11:05:00-05:00
description: "The series of changes that made Bellum Magnum's browser co-op feel local: input queue folding, a jitter buffer, eased prediction, shots at the trigger, server rewind, 30 Hz snapshots and delta encoding, with before and after numbers from each pull request."
series: bellum-magnum
---

**In short:** [Bellum Magnum](https://bellummagnum.com) is a First World War shooter that runs in the browser. Co-op (playing with friends against bots) went live on December 5. Over the next two weeks we fixed five things that made it feel laggy. Here is what you would have felt, what was wrong, and what fixed it. Each fix links to its pull request (PR), the page that shows the code change and how it was tested.

**Update, December 30:** battles now normally run on [a server of their own](/writing/moving-bellum-magnum-battles-to-cloudflare-containers/), a Cloudflare Container.

**Update, December 22:** since [PR 667](https://github.com/cmorterud/bellum-magnum/pull/667), rooms step players, rounds and grenades 60 times a second. Bots, vehicles and guns still step 30 a second. The numbers below were measured at 30. The [engineering article](https://bellummagnum.com/engineering/co-op/) has the cost at 60.

Two terms: the **server** runs the battle, and a **snapshot** is its picture of the battle, sent to each player several times a second. In this post the server is a [Cloudflare Durable Object](https://developers.cloudflare.com/durable-objects/), one per battle. How it is built is in [an earlier post](/writing/bellum-magnum-co-op-durable-objects/). Most numbers below come from local tests or a simulator, not from players.

# 1. Controls felt slow, and stayed slow

**Felt:** a delay between pressing a key and seeing it happen. After a network hiccup it never went away.

**Wrong:** an **input** is what you are pressing at one moment. Your page sent one input per step of the battle, and the server used one per step. A backlog from a hiccup never drained. It added up to **266 ms** for the rest of the match.

**Fix** ([PR 174](https://github.com/cmorterud/bellum-magnum/pull/174), [PR 470](https://github.com/cmorterud/bellum-magnum/pull/470)): when inputs queue up, the server merges the two oldest into one step, keeping presses like fire and reload. Key press to confirmation on Fort Vaux fell from 105 ms to **72 ms** at a 40 ms connection.

# 2. Your soldier snapped back

**Felt:** rubber banding. You walk, and the game yanks you backwards.

**Wrong:** your page predicts your own movement, so you don't wait for the server. When the server steps you differently, it corrects you. Three things made them differ:

* A late input made the server walk you one stride (23 cm) too far.
* A long frame made the page send too few inputs.
* The page drew corrections as instant jumps.

**Fix** ([PR 297](https://github.com/cmorterud/bellum-magnum/pull/297)): the page and server now share the same walking code, and corrections ease out over about a tenth of a second. In a harsh test (lag, jitter, stalls), corrections over 5 cm fell from **53 to 0** in 10 seconds of sprinting.

Later, the same idea fixed jumps, climbs and drops ([PR 450](https://github.com/cmorterud/bellum-magnum/pull/450), [PR 469](https://github.com/cmorterud/bellum-magnum/pull/469)). A player on a 220 ms connection went from being pulled back 28.5 times a minute to once.

# 3. Other soldiers froze, then jumped

**Felt:** enemies stop dead, then hurry forward.

**Wrong:** your page draws other soldiers slightly in the past, so it always has a later snapshot to move toward. When a snapshot arrived late, it ran out and the world stopped. This happened 5 to 12 times a minute, even on a perfect server.

**Fix** ([PR 453](https://github.com/cmorterud/bellum-magnum/pull/453)): the page carries soldiers on along their last movement for up to 66 ms, then eases them to the real position. In a 90-second test with four players:

| | Before | After |
|---|---|---|
| World standing still, per minute | 7.3–12 | 2.7–3.3 |
| Visible jumps | 1,211–2,379 | 339–374 |

Two smaller fixes sit alongside this. Server slowdowns, mostly from bots re-planning routes after craters, looked like network trouble, so we made them cheaper ([PR 240](https://github.com/cmorterud/bellum-magnum/pull/240), [PR 301](https://github.com/cmorterud/bellum-magnum/pull/301), [PR 317](https://github.com/cmorterud/bellum-magnum/pull/317)). And [PR 316](https://github.com/cmorterud/bellum-magnum/pull/316) fixed animation that ran at half speed between snapshots. Tanks were creeping 5 mm a frame, then jumping 42 mm.

# 4. Shots landed behind the target

**Felt:** you aim at a running bot, fire, and miss.

**Wrong:** you see the battle 100 to 250 ms in the past, but the server judged your shot against the present.

**Fix** ([PR 241](https://github.com/cmorterud/bellum-magnum/pull/241)): the server judges your shot against where targets stood on your screen. [PR 447](https://github.com/cmorterud/bellum-magnum/pull/447) did the same for bayonets. [PR 316](https://github.com/cmorterud/bellum-magnum/pull/316) also shows your own muzzle flash and recoil the moment you pull the trigger, instead of a quarter second later.

# 5. A live room turned to 2 to 3 seconds of lag

**Felt:** everything delayed by seconds.

**Wrong:** at 32 a side with 30 snapshots a second, each player was sent about **550 KB/s**. Home connections couldn't keep up, so snapshots queued, each one already stale.

**Fix**, the same night:

1. [PR 487](https://github.com/cmorterud/bellum-magnum/pull/487) cut co-op to 16 a side for now.
2. [PR 498](https://github.com/cmorterud/bellum-magnum/pull/498) stopped sending to a player whose connection is backed up. They skip a few snapshots and then catch up. Everyone else is unaffected.
3. [PR 499](https://github.com/cmorterud/bellum-magnum/pull/499) sent only what changed since the last snapshot. A 32-a-side snapshot fell from 20.0 KB to **8.2 KB**.

A live 16-a-side room then ran 145 to 265 KB/s per player, and [PR 504](https://github.com/cmorterud/bellum-magnum/pull/504) restored 32 a side. When we wrote this there was no live 32-a-side reading. In a [simulated match](https://bellummagnum.com/engineering/co-op/), the same 32-a-side match costs each player 156 KB/s at 30 steps a second and 182 KB/s at 60. The extra snapshots are small ones.

# What held up

* **Measure what the screen shows, not only the server.** The server looked healthy while players saw freezes.
* **Share code between the page and the server.** Most rubber banding was two copies of the same math disagreeing.
* **Drop stale data instead of queuing it.** A snapshot a second old is worth nothing.

The engineer's version, with the code and every measurement, is [Real-time co-op in one Durable Object per room](https://bellummagnum.com/engineering/co-op/). To play, go to [bellummagnum.com](https://bellummagnum.com).
