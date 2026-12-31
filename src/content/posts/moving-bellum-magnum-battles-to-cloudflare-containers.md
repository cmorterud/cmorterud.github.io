---
title: "Giving each Bellum Magnum battle its own Cloudflare Container"
date: 2026-12-30T22:54:00-05:00
updated: 2026-12-31T11:05:00-05:00
description: "Online battles in Bellum Magnum ran inside a shared Cloudflare Worker and sometimes ran late. We moved each battle to a Container of its own, with a fallback to the old way. What it fixed, what it cost, and what Cloudflare still decides for us."
series: bellum-magnum
---

**In short:** [Bellum Magnum](https://bellummagnum.com) is a First World War shooter that runs in the browser. Its online battles used to run inside a shared Cloudflare Worker, and now and then one ran late. Players saw "Connection uneven". Since December 29, each battle runs in a Cloudflare Container of its own. If anything goes wrong with the container, the old way takes over. This post covers why we moved, what we measured, and what we still can't control.

Three terms, in plain words:

* **Cloudflare** is the company whose computers run the game's server.
* A [**Worker**](https://developers.cloudflare.com/workers/) is a small program on those computers. It shares a machine with other people's programs.
* A [**Container**](https://developers.cloudflare.com/containers/) is a bigger program that runs apart from the others. You choose how much processor and memory it may use.

# The problem

A battle server does one job over and over. 60 times a second, it moves every soldier and bullet forward one step. Many times a second, it sends each player a picture of the battle, called a **snapshot**. If the server is slow, the picture arrives late and the game stutters.

We count a snapshot as **late** when it is more than 80 ms (eighty thousandths of a second) behind. How the rooms were first built is in [an earlier post](/writing/bellum-magnum-co-op-durable-objects/). The short version: each battle lives in a [**Durable Object**](https://developers.cloudflare.com/durable-objects/), which is one small room that Cloudflare keeps alive for as long as someone is in it.

A Worker shares its machine. When a neighbour is busy, your room gets less processor time. To see what that does, we limited a room to a fraction of one processor on our own machine (three 60-second battles each on Spring Offensive, Ypres and Mons):

| Room's processor | Late, on average | Late, worst battle |
|---|---|---|
| A whole processor | 0% | 0% |
| Half | 5% | 14% |
| A quarter | 54% | 95% |
| Live rooms, same day | 28% | 77% |

The last row is the real game: six battles each on Spring Offensive and Ypres. On average it did worse than our test room with half a processor. So we tried giving each battle more processor of its own.

# The change

The work landed over two days, as a series of small pull requests. A pull request (PR) is a proposed change to the code. Each link below shows what changed and how we tested it.

**Step 1: a trial, with no change for players** ([PR 1144](https://github.com/cmorterud/bellum-magnum/pull/1144)). A workflow we start by hand put a container up, played battles on it and on the live rooms in turn, and compared them. On our own machine first, held to one processor, the container was late at most 0.1% of the time. Without a key it answered 404, so nobody else could use it.

**Step 2: the real thing, switched off** ([PR 1147](https://github.com/cmorterud/bellum-magnum/pull/1147)). One Durable Object a room starts a container, hands the players' connections to it, and stops it a minute or so after the last player leaves. The container runs the game's own room code, unchanged, in [workerd](https://github.com/cloudflare/workerd), the program Cloudflare uses to run Workers. It [can't reach the internet](https://developers.cloudflare.com/containers/api/durable-object-container/#start). Anything it needs to report goes out through a narrow door.

**Step 3: switched on** ([PR 1148](https://github.com/cmorterud/bellum-magnum/pull/1148)). One setting, `COOP_SERVERS`, turns it on or off. Setting it to `off` and deploying undoes the whole change.

# The fallback

A container can fail to start, or start slowly. So the live Worker keeps the room itself, as before, when:

* servers are switched off,
* a limit we set has been reached,
* the server is another build than the page,
* or a server isn't up within 10 seconds.

Players notice nothing except an occasional late battle. A room that starts in one place stays there while anyone is in it.

# Things that went wrong

**A battle stopped in the middle.** A container has an [inactivity timeout](https://developers.cloudflare.com/containers/api/durable-object-container/#setinactivitytimeout): Cloudflare stops it when nobody seems to be using it. In the trial that was set to 60 seconds. Players' connections pass through the Durable Object, and in our tests that didn't count as use, so the container was stopped mid-battle. The fix is an [alarm](https://developers.cloudflare.com/durable-objects/api/alarms/), a timer that wakes the Durable Object. Every 30 seconds it checks on the container, and that counts as use ([PR 1147](https://github.com/cmorterud/bellum-magnum/pull/1147)).

**A new server was slow for five seconds.** In the daytime test, every battle on a fresh server was late in its first five seconds. The runtime had not yet compiled the code used most. Now a new server plays a battle against itself while the first players join, and stops as theirs begins ([PR 1151](https://github.com/cmorterud/bellum-magnum/pull/1151)). On our machine, with a room held to 0.6 of a processor, the first 15 seconds were late 19% of the time without it and 3% with it.

**The first player waited.** The server started only after the page had loaded and tried to join. In 7 of 10 battles the first try gave up after 5 seconds. Now the page asks for the server as it opens, so it starts while the battlefield loads. In one test on our machine, the first player got in after 0.7 seconds on Spring Offensive, against 2.2 before ([PR 1167](https://github.com/cmorterud/bellum-magnum/pull/1167)).

**One processor was not enough for a full battle.** One processor was too slow for a full 32-player battle in some cities. We timed three full battles at once, 60 seconds each ([PR 1219](https://github.com/cmorterud/bellum-magnum/pull/1219) built the test, [PR 1242](https://github.com/cmorterud/bellum-magnum/pull/1242) made the change, [PR 1246](https://github.com/cmorterud/bellum-magnum/pull/1246) has the latest numbers):

| Processors a server | Late, on average | Late, worst battle |
|---|---|---|
| One | 24% | 99.8% |
| Two | 0.4% | 5.9% |

Cloudflare [charges processor time as it is used](https://developers.cloudflare.com/containers/platform/pricing/), and one room can keep only one processor busy. So the second processor costs little, and each server now has two.

# What it costs

These come from [Cloudflare's price list](https://developers.cloudflare.com/containers/platform/pricing/). A server has 1 GiB of memory (about a gigabyte), which is charged at 0.9 cents an hour. Processor time is charged as used, 7 cents for an hour of a busy one. A two-player battle uses about a quarter of a processor, so about 3 cents an hour in all.

[Cloudflare's spending limits](https://developers.cloudflare.com/billing/manage/spend-management/) cover Workers and Durable Objects, but not containers yet. And the [kind of container we use](https://developers.cloudflare.com/workers/wrangler/configuration/#durable_object-scheduling-policy) has no setting for how many may run at once. So we wrote two limits of our own: at most 50 servers at once, and 300 server hours a month. They started lower, at 10 and 100 ([PR 1147](https://github.com/cmorterud/bellum-magnum/pull/1147)). Past either, new battles run in the live Worker ([PR 1248](https://github.com/cmorterud/bellum-magnum/pull/1248)). 300 hours of busy servers would come to about $24 above the [$5 plan](https://developers.cloudflare.com/workers/platform/pricing/). Data costs extra: about $20 to $90 if every one of those hours were a full battle.

# What Cloudflare still decides

We can't choose which city a container runs in. Cloudflare picks, and [its docs say](https://developers.cloudflare.com/containers/concepts/placement/) a container may not run in the same place as its Durable Object. On December 30, from Los Angeles, some battles ran in San Jose and others in Seattle or Dallas. Those were 30 to 40 ms further from the battle's Durable Object.

So each battle now starts four servers, keeps the nearest to its Durable Object, and stops the rest within a second or so ([PR 1277](https://github.com/cmorterud/bellum-magnum/pull/1277), [PR 1280](https://github.com/cmorterud/bellum-magnum/pull/1280)). In 20 test battles, 17 got a server within 3 ms of the object. Their median ping in the game was 43 to 65 ms. The other three got nothing nearer than Dallas or Seattle, and pinged 71 to 97 ms. The extra servers count toward our limits while they run. Each server also records where it ran, so we can check this ([PR 1155](https://github.com/cmorterud/bellum-magnum/pull/1155)).

# What we haven't proven

These tests used automatic players, on our machine and on GitHub's. They were not real people. Fifty servers at once have not been tried on Cloudflare. And one test battle in thirty cut players off with "Service overloaded; retry later", from Cloudflare. We don't know why yet.

Our own health page for the game now counts online play against the $5 plan, and server hours against our limit ([PR 1161](https://github.com/cmorterud/bellum-magnum/pull/1161)).

The details are in [docs/BATTLE_SERVERS.md](https://github.com/cmorterud/bellum-magnum/blob/main/docs/BATTLE_SERVERS.md).
