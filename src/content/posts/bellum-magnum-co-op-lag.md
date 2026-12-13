---
title: "Two weeks of cutting lag and jitter from Bellum Magnum's co-op"
date: 2026-12-13T17:00:00-05:00
description: "The series of changes that made Bellum Magnum's browser co-op feel local: input queue folding, a jitter buffer, eased prediction, shots at the trigger, server rewind, 30 Hz snapshots and delta encoding, with before and after numbers from each pull request."
series: bellum-magnum
---

[Bellum Magnum](https://bellummagnum.com) is a First World War trench shooter
that runs in the browser. Its co-op went live on December 5. Each room is a
Cloudflare Durable Object running the battle at 30 ticks a second, with up to
four players and the rest of the 32-a-side armies played by bots. How the room
itself works is in
[an earlier post](/writing/bellum-magnum-co-op-durable-objects/). This one is
about what came after: two weeks of pull requests whose goal was to make the
game feel the way it does in single player.

"Lag" turned out to be four separate problems, each with its own fix:

- **Input delay:** time from a key press to its effect on screen.
- **Rubber banding:** your own soldier pulled back when the page's prediction
  and the server disagree.
- **Freezes and jumps:** other soldiers stopping and then hurrying on when a
  snapshot is late.
- **Backed-up links:** snapshots queuing in a socket faster than the
  connection can drain them.

Numbers below come from each pull request. Most are from local harnesses or
the co-op simulator described further down, not from players, and each one
says which.

# A backlog that never drained

The first playtest over a real connection
([PR 174](https://github.com/cmorterud/sector-control/pull/174)) found that lag
stuck after a spike. The page sent one input per tick and the room consumed one
per tick, so any backlog from a spike stayed for the rest of the match: up to
about 266 ms of extra delay. The room now folds the two oldest inputs into one
tick once more than two are waiting, keeping one-shot presses like fire and
reload.

The same PR added a playout buffer. Other soldiers are drawn behind the newest
snapshot by one snapshot gap plus the 90th-percentile jitter of the last four
seconds, plus 5 ms, capped at 250 ms. The playout clock never jumps to a new
delay. It runs up to 10% slow or 25% fast until it gets there. On a steady link
the delay stays at one gap.

It also added a ping indicator measured from input sent to input confirmed.
That number became the main measure of input delay for the rest of the work.

# Server stalls look like network jitter

Players on big maps saw "Your connection is uneven" while the network was fine.
The room was the cause. A slow tick holds back the snapshot that follows it,
and the playout buffer reads that as jitter, so a CPU spike on the server
shows up as a longer delay for every player.

Three fixes:

| PR | Cause | Before | After |
|---|---|---|---|
| [240](https://github.com/cmorterud/sector-control/pull/240) | Bot route rebuilds after shellfire, capped by count per tick | tick p99 43 ms, max 86 ms | 34 ms, 67 ms |
| [301](https://github.com/cmorterud/sector-control/pull/301) | Each new crater restarted a rebuild in progress, so it almost never finished | tick p95 22 ms | 11 ms |
| [317](https://github.com/cmorterud/sector-control/pull/317) | Gas exposure rebuilt every strike's patches on every route query | ticks over 30 ms: 39 in 3,000 | 9 |

PR 240 found that time budgets never fired in the Worker: its clock doesn't
advance during CPU work, so a budget has to count steps instead. All three were
measured in Node on Spring Offensive at 32 a side.

# Hits where you aimed

Players see the battle 100 to 250 ms in the past, so a shot at a running bot
landed behind him.
[PR 241](https://github.com/cmorterud/sector-control/pull/241) added server
rewind. Each input carries the tick the screen was drawing, and the room judges
that player's rounds against a ring buffer of the last 14 ticks of soldier
poses, clamped to 400 ms. In the test, a shot at a bot crossing at 5 m/s, 8 m
away, misses without rewind and hits with it.
[PR 447](https://github.com/cmorterud/sector-control/pull/447) did the same for
bayonet thrusts and started the thrust on the page at the key press.

# Rubber banding while walking

[PR 297](https://github.com/cmorterud/sector-control/pull/297) fixed visible
rubber banding on a normal walk. There were three causes:

1. **The room and the page disagreed about steps.** When an input arrived a
   tick late, the room walked the soldier on a guess of the last input and then
   walked the late input as well, ending one stride (23 cm) ahead. Folded inputs
   dropped a stride. Now a tick with no input takes no step, the late step is
   walked when it arrives, and folds walk both steps. The room and the page
   share one walking function, so the server's soldier lands exactly where the
   page predicted.
2. **Long frames dropped inputs.** A 100 ms frame sent two inputs for three
   ticks. Co-op now sends up to six owed inputs.
3. **Corrections were drawn as jumps.** The page now draws between the last two
   predicted steps and eases a correction out over about 0.1 s. A teleport over
   1.5 m still snaps.

With 40 ms latency, up to 60 ms jitter, a 130 ms page stall every 1.5 s and a
doubled server tick every 0.9 s, corrections over 5 cm went from 53 to 0 in a
10-second sprint.

[PR 299](https://github.com/cmorterud/sector-control/pull/299) fixed the worst
single case. On the emplaced machine gun, every snapshot reset the page's aim
to the server's, which was a round trip old, so the gun snapped back. The page
now keeps its own aim, clamped to the gun's arc.

# Judder on a perfect connection

[PR 316](https://github.com/cmorterud/sector-control/pull/316) found judder at
15 Hz even with no network delay. Animation clocks were computed from a blend
factor that spans one tick in single player and two ticks between co-op
snapshots, so they ran at half speed and then jumped. Tanks crept 5 mm a frame
and then jumped 42 mm. Other soldiers turned in steps because their facing was
never blended. After the fix, a moving tank's frame steps are 9.3 mm at p50 and
9.7 mm at worst.

The same PR shows your own shot the moment the trigger goes down, when the
server is certain to fire it. Before, the bang, flash and recoil waited about a
quarter of a second for the server. The round's flight and what it hits stay
the server's. In the test, all 6 rifle shots showed within 40 ms of the press.

# Measuring what players feel

By this point the nightly co-op simulator
([PR 366](https://github.com/cmorterud/sector-control/pull/366)) was running: a
real room on the Worker's timer with four real clients over lagged, jittery
links at 40, 90, 140 and 220 ms round trips, played by bot pilots.
[PR 446](https://github.com/cmorterud/sector-control/pull/446) made it measure
the players' screens: eased corrections, snaps, pulls back against the
direction of travel, and frames where the world stood still waiting for a
snapshot.

The first run found a bug in the simulator. Pilots sent moves the room refuses,
and every refused input became a correction of 20 to 120 cm. After that fix,
own-soldier corrections went from 13–17 per run down to 0–2, which showed the
real prediction was better than it had looked. It also found one real bug: at
round trips over 140 ms, the 2 m teleport check fired on 29% of frames and
turned eased landings into snaps.

# Drops and jumps

The page stopped predicting during a hop or a fall and drew the server's copy,
about 95 ms behind, which pulled the soldier back 0.3 to 1.5 m and threw them
forward on landing.
[PR 450](https://github.com/cmorterud/sector-control/pull/450) shared the hop
and fall code with the page. For the 220 ms player, pulls back went from 28.5
to 1 a minute.

A jump press still stood the soldier still for a round trip, because only the
server knew whether it would be a climb or a hop.
[PR 469](https://github.com/cmorterud/sector-control/pull/469) shared the climb
planner too, so the page starts the jump at the press. At 140 ms, pulls back
went from 2.5 a minute to none.

# Late snapshots

The playout clock stopped hard at the newest snapshot. A snapshot later than
the jitter budget froze every other soldier, 5 to 12 times a minute. Fort
Vaux, where the room never stalls, had the same rate, so this was the network.
[PR 453](https://github.com/cmorterud/sector-control/pull/453) lets the clock
run up to 66 ms past the newest snapshot and carries other soldiers on along
their last motion. The late snapshot picks them up from where they were drawn.

| Night raid, 90 s, 4 players | Before | After |
|---|---|---|
| World standing still per minute | 7.3–12 | 2.7–3.3 |
| Visible jumps of other soldiers | 1,211–2,379 | 339–374 |
| Jump size, p95 | 37–44 cm | 16 cm |

# 30 snapshots a second

[PR 455](https://github.com/cmorterud/sector-control/pull/455) doubled the
snapshot rate from 15 to 30 a second. Other soldiers' playout delay went from
89–102 ms to 60–73 ms at p50. Bandwidth roughly doubled, to about 170 KB/s per
player on Spring Offensive after compression.

The input delay barely moved, because most of it was a queue in the room.
Folding only started at more than two waiting inputs, so on a steady link one
input always sat a full tick.
[PR 470](https://github.com/cmorterud/sector-control/pull/470) folds a backlog
that stays at two or more for half a second.

| Input to confirm, p50 | 40 ms | 90 ms | 140 ms | 220 ms |
|---|---|---|---|---|
| Fort Vaux, before | 105 | 159 | 181 | 279 |
| Fort Vaux, after | 72 | 127 | 181 | 250 |

# When the pipe is the problem

Bandwidth came up three times.

[PR 154](https://github.com/cmorterud/sector-control/pull/154), before launch,
moved each player's own inventory and HUD into their own packet and out of the
shared one. A replay of the same 8-minute round went from 235 MB to 52 MB of
JSON per seat.

[PRs 267 and 268](https://github.com/cmorterud/sector-control/pull/268) came
from a live profile. They encoded crater cells as runs and sent soldier cards
and resting weapons only when they changed: 630 to 280 KB/s raw per player at
32 a side.

The third time was in a live room. After the move to 30 Hz, a 32-a-side match
ran about 550 KB/s out per player, sockets queued up to 500 KB, and players saw
2 to 3 seconds of round trip. Three changes followed on the same night:

1. [PR 487](https://github.com/cmorterud/sector-control/pull/487) cut co-op to
   16 a side and kept 30 Hz.
2. [PR 498](https://github.com/cmorterud/sector-control/pull/498) stopped
   queuing snapshots for a player whose socket holds more than 48 KB. That
   player skips ticks, and the first snapshot after the buffer drains carries
   everything they missed. Everyone else keeps 30 Hz.
3. [PR 499](https://github.com/cmorterud/sector-control/pull/499) sent only
   fields that changed since the last snapshot. Most of a soldier's fields,
   such as timers and poses, stay the same from tick to tick. At 32 a side, a
   snapshot went from 20.0 KB to 8.2 KB raw, and from 5.5 to 2.8 KB compressed.

A live 16-a-side room on the new encoding then ran 145 to 265 KB/s per player
with send buffers at zero, and
[PR 504](https://github.com/cmorterud/sector-control/pull/504) went back to 32 a
side. There is no live 32-a-side reading on deltas yet. The measured 8.2 KB
snapshot works out to about 250 KB/s at 30 Hz.

# What held up

- **Measure the screen, not only the server.** The room looked healthy while
  players saw freezes. The felt-lag counters in the simulator found the drop,
  jump and landing problems that tick timings never would.
- **Share the simulation code with the client.** Most rubber banding came from
  the page and the room computing a step differently. Sharing the walk, hop,
  fall and climb functions removed whole classes of correction.
- **Predict only what the server is sure to accept.** Shots and thrusts show
  at the press only when the server will take them. Everything else waits.
- **A server stall is a network problem to the player.** Every tick spike
  widened every player's jitter buffer.
- **Drop stale data instead of queuing it.** A snapshot that is a second old
  is worth nothing. Skipping it costs far less than delivering it.

The full architecture, with figures, is in
[Real-time co-op in one Durable Object per room](https://bellummagnum.com/engineering/co-op/).
Play at [bellummagnum.com](https://bellummagnum.com).
