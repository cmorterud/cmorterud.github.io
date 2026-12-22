---title: "Two weeks of cutting lag and jitter from Bellum Magnum's co-op"
date: 2026-12-13T17:00:00-05:00
description: "The series of changes that made Bellum Magnum's browser co-op feel local: input queue folding, a jitter buffer, eased prediction, shots at the trigger, server rewind, 30 Hz snapshots and delta encoding, with before and after numbers from each pull request."
series: bellum-magnum
---
**In short:** [Bellum Magnum](https://bellummagnum.com) is a First World War trench shooter that runs in the browser. Its co-op went live on December 5. For the next two weeks I shipped pull requests to make it feel as smooth as single player. "Lag" turned out to be four different problems, and each needed its own fix.

Each room is a Cloudflare Durable Object (one small server per room) running the battle at 30 ticks a second, with up to four players and bots filling the 32-a-side armies. [An earlier post](/writing/bellum-magnum-co-op-durable-objects/) explains how the room works.

# The four problems

* **Input delay:** time from a key press to its effect on screen.
* **Rubber banding:** your own soldier gets pulled back when the page's prediction and the server disagree.
* **Freezes and jumps:** other soldiers stop, then hurry on, when a snapshot is late.
* **Backed-up links:** snapshots queue in a socket faster than the connection can drain them.

A *snapshot* is the server's picture of the battle. The page also *predicts* your own movement, so you don't wait for the server.

Numbers come from each pull request. Most are from local test harnesses or the co-op simulator described below, not from players. Each one says which.

# 1. A backlog that never drained

**Problem.** The first playtest over a real connection ([PR 174](https://github.com/cmorterud/bellum-magnum/pull/174)) showed lag that stuck after a spike. The page sent one input per tick and the room consumed one per tick, so a backlog from a spike stayed for the whole match: up to about **266 ms** of extra delay.

**Fix.** The room folds the two oldest inputs into one tick once more than two are waiting. One-shot presses like fire and reload are kept.

The same PR added:

* **A playout buffer.** Other soldiers are drawn behind the newest snapshot by one snapshot gap, plus the 90th-percentile jitter of the last four seconds, plus 5 ms, capped at 250 ms. The clock never jumps to a new delay. It runs up to 10% slow or 25% fast until it gets there.
* **A ping indicator**, measured from input sent to input confirmed. That became the main measure of input delay for the rest of the work.

# 2. Server stalls look like network jitter

**Problem.** Players on big maps saw "Your connection is uneven" while the network was fine. A slow server tick holds back the snapshot after it. The playout buffer reads that as jitter, so a CPU spike on the server became a longer delay for every player.

**Fixes.** Measured in Node on Spring Offensive at 32 a side:

| PR | Cause | Before | After |
|---|---|---|---|
| [240](https://github.com/cmorterud/bellum-magnum/pull/240) | Bot route rebuilds after shellfire, capped by count per tick | tick p99 43 ms, max 86 ms | 34 ms, 67 ms |
| [301](https://github.com/cmorterud/bellum-magnum/pull/301) | Each new crater restarted a rebuild in progress, so it almost never finished | tick p95 22 ms | 11 ms |
| [317](https://github.com/cmorterud/bellum-magnum/pull/317) | Gas exposure rebuilt every strike's patches on every route query | ticks over 30 ms: 39 in 3,000 | 9 |

PR 240 also found that time budgets never fired in the Worker. Its clock doesn't advance during CPU work, so a budget has to count steps instead.

# 3. Hits where you aimed

**Problem.** Players see the battle 100 to 250 ms in the past, so a shot at a running bot landed behind him.

**Fix: server rewind** ([PR 241](https://github.com/cmorterud/bellum-magnum/pull/241)). Each input carries the tick the screen was drawing. The room judges that player's rounds against a ring buffer of the last 14 ticks of soldier poses, clamped to 400 ms.

**Test.** A shot at a bot crossing at 5 m/s, 8 m away, misses without rewind and hits with it.

[PR 447](https://github.com/cmorterud/bellum-magnum/pull/447) did the same for bayonet thrusts, and started the thrust on the page at the key press.

# 4. Rubber banding while walking

[PR 297](https://github.com/cmorterud/bellum-magnum/pull/297) fixed visible rubber banding on a normal walk. Three causes:

1. **The room and the page disagreed about steps.** When an input arrived a tick late, the room walked the soldier on a guess of the last input, then walked the late input too. That ended one stride (**23 cm**) ahead. Folded inputs dropped a stride. Now a tick with no input takes no step, the late step is walked when it arrives, and folds walk both steps. The room and the page share one walking function, so the server's soldier lands exactly where the page predicted.
2. **Long frames dropped inputs.** A 100 ms frame sent two inputs for three ticks. Co-op now sends up to six owed inputs.
3. **Corrections were drawn as jumps.** The page now draws between the last two predicted steps and eases a correction out over about 0.1 s. A teleport over 1.5 m still snaps.

**Result.** With 40 ms latency, up to 60 ms jitter, a 130 ms page stall every 1.5 s and a doubled server tick every 0.9 s, corrections over 5 cm went from **53 to 0** in a 10-second sprint.

**The worst single case** ([PR 299](https://github.com/cmorterud/bellum-magnum/pull/299)): the emplaced machine gun. Every snapshot reset the page's aim to the server's, which was a round trip old, so the gun snapped back. The page now keeps its own aim, clamped to the gun's arc.

# 5. Judder on a perfect connection

[PR 316](https://github.com/cmorterud/bellum-magnum/pull/316) found judder at 15 Hz even with no network delay.

* **Cause.** Animation clocks came from a blend factor that spans one tick in single player and two ticks between co-op snapshots. They ran at half speed, then jumped.
* **Symptoms.** Tanks crept 5 mm a frame, then jumped 42 mm. Other soldiers turned in steps because their facing was never blended.
* **Result.** A moving tank's frame steps are now 9.3 mm at p50 and 9.7 mm at worst.

The same PR shows your own shot the moment the trigger goes down, when the server is certain to fire it. Before, the bang, flash and recoil waited about a quarter of a second. The round's flight and what it hits stay the server's. In the test, all 6 rifle shots showed within 40 ms of the press.

# 6. Measuring what players feel

By now the nightly co-op simulator ([PR 366](https://github.com/cmorterud/bellum-magnum/pull/366)) was running. It plays a real room on the Worker's timer with four real clients over lagged, jittery links at 40, 90, 140 and 220 ms round trips, played by bot pilots.

[PR 446](https://github.com/cmorterud/bellum-magnum/pull/446) made it measure the players' screens: eased corrections, snaps, pulls back against the direction of travel, and frames where the world stood still waiting for a snapshot.

* **A simulator bug.** Pilots sent moves the room refuses, and every refused input became a correction of 20 to 120 cm. After the fix, own-soldier corrections fell from 13–17 per run to 0–2. The real prediction was better than it had looked.
* **A real bug.** At round trips over 140 ms, the 2 m teleport check fired on **29%** of frames and turned eased landings into snaps.

# 7. Drops and jumps

**Problem.** The page stopped predicting during a hop or a fall and drew the server's copy, about 95 ms behind. That pulled the soldier back 0.3 to 1.5 m, then threw them forward on landing.

* [PR 450](https://github.com/cmorterud/bellum-magnum/pull/450) shared the hop and fall code with the page. For the 220 ms player, pulls back went from **28.5 to 1** a minute.
* A jump press still stood the soldier still for a round trip, because only the server knew whether it would be a climb or a hop. [PR 469](https://github.com/cmorterud/bellum-magnum/pull/469) shared the climb planner too, so the page starts the jump at the press. At 140 ms, pulls back went from 2.5 a minute to none.

# 8. Late snapshots

**Problem.** The playout clock stopped hard at the newest snapshot. A snapshot later than the jitter budget froze every other soldier, 5 to 12 times a minute. Fort Vaux, where the room never stalls, had the same rate, so this was the network.

**Fix** ([PR 453](https://github.com/cmorterud/bellum-magnum/pull/453)). The clock may run up to 66 ms past the newest snapshot, and other soldiers carry on along their last motion. The late snapshot picks them up from where they were drawn.

| Night raid, 90 s, 4 players | Before | After |
|---|---|---|
| World standing still per minute | 7.3–12 | 2.7–3.3 |
| Visible jumps of other soldiers | 1,211–2,379 | 339–374 |
| Jump size, p95 | 37–44 cm | 16 cm |

# 9. 30 snapshots a second

[PR 455](https://github.com/cmorterud/bellum-magnum/pull/455) doubled the snapshot rate from 15 to 30 a second.

* Other soldiers' playout delay went from 89–102 ms to **60–73 ms** at p50.
* Bandwidth roughly doubled, to about 170 KB/s per player on Spring Offensive after compression.

Input delay barely moved. Most of it was a queue in the room: folding only started at more than two waiting inputs, so on a steady link one input always sat a full tick. [PR 470](https://github.com/cmorterud/bellum-magnum/pull/470) folds a backlog that stays at two or more for half a second.

| Input to confirm, p50 (ms) | 40 ms link | 90 ms | 140 ms | 220 ms |
|---|---|---|---|---|
| Fort Vaux, before | 105 | 159 | 181 | 279 |
| Fort Vaux, after | 72 | 127 | 181 | 250 |

# 10. When the pipe is the problem

Bandwidth came up three times.

1. **Before launch** ([PR 154](https://github.com/cmorterud/bellum-magnum/pull/154)). Each player's own inventory and HUD moved into their own packet, out of the shared one. A replay of the same 8-minute round went from **235 MB to 52 MB** of JSON per seat.
2. **From a live profile** ([PRs 267 and 268](https://github.com/cmorterud/bellum-magnum/pull/268)). Crater cells were encoded as runs, and soldier cards and resting weapons were sent only when they changed. Raw bandwidth per player at 32 a side fell from 630 to **280 KB/s**.
3. **In a live room.** After the move to 30 Hz, a 32-a-side match ran about 550 KB/s out per player. Sockets queued up to 500 KB and players saw 2 to 3 seconds of round trip. Three changes followed on the same night:
   * [PR 487](https://github.com/cmorterud/bellum-magnum/pull/487) cut co-op to 16 a side and kept 30 Hz.
   * [PR 498](https://github.com/cmorterud/bellum-magnum/pull/498) stopped queuing snapshots for a player whose socket holds more than 48 KB. That player skips ticks, and the first snapshot after the buffer drains carries everything they missed. Everyone else keeps 30 Hz.
   * [PR 499](https://github.com/cmorterud/bellum-magnum/pull/499) sent only fields that changed since the last snapshot. Most of a soldier's fields, such as timers and poses, stay the same from tick to tick. At 32 a side, a snapshot went from 20.0 KB to **8.2 KB** raw, and from 5.5 to 2.8 KB compressed.

A live 16-a-side room on the new encoding ran 145 to 265 KB/s per player with send buffers at zero. [PR 504](https://github.com/cmorterud/bellum-magnum/pull/504) then went back to 32 a side. There is no live 32-a-side reading on deltas yet. The measured 8.2 KB snapshot works out to about 250 KB/s at 30 Hz.

# What held up

* **Measure the screen, not only the server.** The room looked healthy while players saw freezes. The felt-lag counters in the simulator found the drop, jump and landing problems that tick timings never would.
* **Share the simulation code with the client.** Most rubber banding came from the page and the room computing a step differently. Sharing the walk, hop, fall and climb functions removed whole classes of correction.
* **Predict only what the server is sure to accept.** Shots and thrusts show at the press only when the server will take them. Everything else waits.
* **A server stall is a network problem to the player.** Every tick spike widened every player's jitter buffer.
* **Drop stale data instead of queuing it.** A snapshot a second old is worth nothing. Skipping it costs far less than delivering it.

The full architecture, with figures, is in [Real-time co-op in one Durable Object per room](https://bellummagnum.com/engineering/co-op/). Play at [bellummagnum.com](https://bellummagnum.com).
