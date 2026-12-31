---
title: "Giving each Bellum Magnum battle its own Cloudflare Container"
date: 2026-12-31T10:00:00-05:00
description: "Online battles in Bellum Magnum ran inside a shared Cloudflare Worker and sometimes ran late. I moved each battle to a Container of its own, with a fallback to the old way. What it fixed, what it cost, and what Cloudflare still decides for me."
series: bellum-magnum
---

**In short:** [Bellum Magnum](https://bellummagnum.com) is a First World War shooter that runs in the browser. Its online battles used to run inside a shared Cloudflare Worker, and now and then one ran late. Players saw "Connection uneven". Since December 29, each battle runs in a Cloudflare Container of its own. If anything goes wrong with the container, the old way takes over. This post covers why I moved, what I measured, and what I still can't control.

Two terms. A **Worker** is a small program that runs on Cloudflare's network, on a machine shared with other people's programs. A **Container** is a whole program of your own, with processors and memory set aside for it.

# The problem

A battle server does one job over and over. It steps the battle 60 times a second and sends each player a picture of it, called a **snapshot**. If a step takes too long, the snapshot arrives late and the game stutters.

I count a snapshot as **late** when it is more than 80 ms behind. How the rooms were first built is in [an earlier post](/writing/bellum-magnum-co-op-durable-objects/).

A Worker shares its machine. When a neighbour is busy, your room gets less processor time. I held a room to a fraction of a processor on a development machine to see what that does (three 60-second battles each on Spring Offensive, Ypres and Mons):

| Room's processor | Late, on average | Late, worst battle |
|---|---|---|
| A whole processor | 0% | 0% |
| Half | 5% | 14% |
| A quarter | 54% | 95% |
| Live rooms, same day | 28% | 77% |

The live rooms did worse than a room with half a processor. A server with processors of its own removes that guess.

# The change

The work landed over two days, in small pull requests.

**1. A trial, with no change for players** ([PR 1144](https://github.com/cmorterud/bellum-magnum/pull/1144)). A workflow I start by hand put a container up, played battles on it and on the live rooms in turn, and compared them. Held to one processor, the container was more than 80 ms late at most 0.1% of the time. Without a key it answered 404, so nobody else could use it.

**2. The real thing, switched off** ([PR 1147](https://github.com/cmorterud/bellum-magnum/pull/1147)). One Durable Object a room starts a container, hands the players' connections to it, and stops it a minute or so after the last player leaves. The container runs the game's own room code, unchanged, in workerd (Cloudflare's runtime). It can't reach the internet. Anything it needs to report goes out through a narrow door.

**3. Switched on** ([PR 1148](https://github.com/cmorterud/bellum-magnum/pull/1148)). One setting, `COOP_SERVERS`, turns it on or off. Setting it to `off` and deploying undoes the whole change.

# The fallback

A container can fail to start, or start slowly. So the live Worker keeps the room itself, as before, when:

* servers are switched off,
* a limit I set has been reached,
* the server is another build than the page,
* or a server isn't up within 10 seconds.

Players notice nothing except an occasional late battle. A room that starts in one place stays there while anyone is in it.

# Things that went wrong

**A battle stopped in the middle.** Cloudflare stops a container when it looks idle for 60 seconds. Players' connections pass through the Durable Object, and that doesn't count as use. The container was being stopped mid-battle. The fix is an alarm every 30 seconds that looks at the container.

**A new server was slow for five seconds.** In the daytime test, every battle on a fresh server was late in its first five seconds. The runtime had not yet compiled the code used most. Now a new server plays a battle against itself while the first players join, and stops as theirs begins ([PR 1151](https://github.com/cmorterud/bellum-magnum/pull/1151)). With a room held to 0.6 of a processor, the first 15 seconds were late 19% of the time without it and 3% with it.

**The first player waited.** The server started only after the page had loaded and tried to join. In 7 of 10 battles the first try gave up after 5 seconds. Now the page asks for the server as it opens, so it starts while the battlefield loads. The first player was seated after 0.7 s on Spring Offensive, against 2.2 s ([PR 1167](https://github.com/cmorterud/bellum-magnum/pull/1167)).

**One processor was not enough for a full battle.** I timed three full 32-player battles at once, 60 seconds each ([PR 1242](https://github.com/cmorterud/bellum-magnum/pull/1242)):

| Processors a server | Late, on average | Late, worst battle |
|---|---|---|
| One | 24% | 99.8% |
| Two | 0.4% | 5.9% |

Cloudflare charges processor time as it is used, and one room can keep only one processor busy. So the second processor costs little, and each server now has two.

# What it costs

A server has 1 GiB of memory, which is charged by size at 0.9 cents an hour. Processor time is charged as used, 7 cents for an hour of a busy one. A two-player battle uses about a quarter of a processor, so about 3 cents an hour in all.

Cloudflare's spending limits don't cover containers, and this kind has no limit on how many run at once. So I wrote two limits of my own. At most 50 servers at once, and 300 server hours a month. Past either, new battles run in the live Worker ([PR 1248](https://github.com/cmorterud/bellum-magnum/pull/1248)). 300 hours of busy servers would come to about $24 above the $5 plan, plus data.

# What Cloudflare still decides

I can't say where a container runs, or near whom. On December 30, from Los Angeles, some battles ran in San Jose and others in Seattle or Dallas. Those were 30 to 40 ms further from the battle's Durable Object.

So each battle now starts four servers, keeps the nearest to its Durable Object, and stops the rest within a second or so ([PR 1277](https://github.com/cmorterud/bellum-magnum/pull/1277), [PR 1280](https://github.com/cmorterud/bellum-magnum/pull/1280)). In 20 test battles, 17 got a server within 3 ms of the object. Their median ping in the game was 43 to 65 ms. The other three got nothing nearer than Dallas or Seattle, and pinged 71 to 97 ms. The extra servers count toward my limits while they run.

# What I haven't proven

These tests ran from GitHub's machines, not from players. Fifty servers at once have not been tried on Cloudflare. And one test battle in thirty cut players off with "Service overloaded; retry later", from Cloudflare. I don't know why yet.

The details are in [docs/BATTLE_SERVERS.md](https://github.com/cmorterud/bellum-magnum/blob/main/docs/BATTLE_SERVERS.md).
