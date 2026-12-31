---
title: "One Playtest, a Test for Every Unit"
date: 2026-11-23T09:00:00-05:00
updated: 2026-12-30T23:30:00-05:00
description: "A playtest of Calculus Belli turned up shells that seemed to land short and bombers that circled forever. Instead of fixing two units, I asked for tests that check every unit against its own data. Those tests found bugs I never saw while playing."
series: sim-engine
legacyUrls:
  - /projects/testing/2026/11/23/one-playtest-a-test-for-every-unit.html
---
**In short:** One playtest of [Calculus Belli](https://calculusbelli.com/) showed me two bugs. Instead of fixing just those two units, I asked for tests that check every unit against its own data. Those tests found four more bugs that I never saw while playing.

# The setup

Calculus Belli (formerly sim-engine) is a real-time strategy game that runs in the browser. At the time of this playtest it had **117 units and structures** across land, sea and air. Each one is a row of data: weapons, range, damage, rate of fire, speed, cost.

How it is built: I wrote the original spec, make the design calls and playtest. AI coding agents write the code, which is [public on GitHub](https://github.com/cmorterud/calculus-belli). So my job is noticing when something is wrong and deciding what "right" means.

# 1. One playtest, nine problems

On November 16 I played a match and wrote down everything that felt wrong. Nine items. Most were small, like the minimap being upside down. Two were not.

**Shells landing short.** I ordered medium tanks to attack the enemy commander. He was in range and they were firing, but the shells landed short. I wrote "a huge problem."

It was not real. The game moves in small steps called **ticks**. The renderer (the part that draws the picture) drew each explosion one tick too early, just short of the real hit. The simulation (the part that decides what happens) was right. The picture was wrong.

**Fighter-bombers circling forever.** They made one pass, then circled without dropping another bomb. This one was real:

* After a pass, a fighter-bomber flew **400 units** past its target before turning back.
* Its bombs carry **840 units** forward after release.
* So it could never get far enough away to line up another drop.

Both were fixed the same day, in [one commit](https://github.com/cmorterud/calculus-belli/commit/2466161) (a saved change to the code). Both left me with the same question.

# 2. What about the other units?

I found these two because I happened to use those units in that match. I will not play enough matches to watch all 117 do every job.

I do not have to. Each unit's data already says what it should do: its weapons, what each can hit, range, damage, fire rate. **That data is a specification**, so tests can be written against the data instead of against one unit.

I asked for tests that every unit can hit each kind of target it is meant to hit:

* Every tank damages a ground target at its maximum range.
* Every bomber drops a bomb on every pass.
* Every anti-air weapon hits an aircraft flying over.

They live in one file, [`weapons_test.rs`](https://github.com/cmorterud/calculus-belli/blob/main/crates/sim-core/tests/weapons_test.rs).

The check is per weapon, not per unit. A battleship has several weapons, so it gets several checks.

# 3. Damage per second checks every weapon at once

Hitting once is a low bar. A unit with three weapons could pass with one working.

So the next test checks that every unit deals the damage per second its data promises, against each kind of target it can attack. It runs standing still, and moving in a straight line beside a moving target.

If any weapon fails to fire, fires too slowly, or misses, the total comes up short.

The test loops over every unit, every kind of target it can attack, standing still and moving. It collects every failure before reporting, so one run lists every broken unit instead of stopping at the first.

It came to **91 cases** ([the commit](https://github.com/cmorterud/calculus-belli/commit/9485666)).

# 4. Testing the tests

A test that never fails might be checking nothing. Two guards:

* The damage test asserts it checked **at least 60 cases**. If a mistake made it skip most units, it fails instead of passing quietly.
* A separate test checks that a tank, an artillery piece, a battleship, a gunship, an anti-air turret and a submarine are among the units checked.

I also broke things on purpose. Silencing the first extra weapon on multi-weapon units made **19 of the 91 cases fail**. So every weapon really does have to fire at its rate and land.

# 5. What the tests found that I never saw

This is why it was worth it.

| Test | What it found |
| --- | --- |
| [Damage per second while moving](https://github.com/cmorterud/calculus-belli/commit/9485666) | A unit given a new move order stopped for a tick while its route was built. Repeated orders made units lurch at half speed, and shots aimed using their speed missed. A moving frigate landed only **40%** of its expected damage. |
| [Every shield](https://github.com/cmorterud/calculus-belli/commit/fc3da98) | A side with nothing left but an army skipped the step that powers shields, so its mobile shields froze. |
| [Every cost](https://github.com/cmorterud/calculus-belli/commit/6ba180f) | Building fell a hair short of done after a whole number of steps, and the extra step was charged in full. Everything cost up to **1.4%** more than its data. A medium tank cost 40.33 instead of 40. |
| [Every transport](https://github.com/cmorterud/calculus-belli/commit/a6c0405) | A heavy transport loading 28 tanks took on 18 and left the rest waiting around it forever. |

None of these are easy to spot while playing:

* A 1.4% cost difference is invisible.
* Frozen shields need a side to lose every builder and structure while keeping an army with mobile shields.
* A half-loaded transport looks like units getting stuck on the way.

The frigate is the closest call. I might have noticed ships missing too often. But "ships seem to miss a lot" is hard to act on. "A moving frigate deals 40% of its expected damage" is not.

# 6. The same idea, everywhere

Within about a day the pattern spread to [build times](https://github.com/cmorterud/calculus-belli/commit/c9ff450), [sight and radar range](https://github.com/cmorterud/calculus-belli/commit/d10ef02), [income](https://github.com/cmorterud/calculus-belli/commit/7727448), [missile defenses](https://github.com/cmorterud/calculus-belli/commit/f99ae70), [repair rates](https://github.com/cmorterud/calculus-belli/commit/b4e3745) and [unit upgrades](https://github.com/cmorterud/calculus-belli/commit/6266955). Each one loops over every row and checks the game matches it.

A side effect: **new units are tested automatically.** Add a unit to the data and it is in every one of these tests on the next run.

# What I took from it

* **Playtesting** tells me whether the data is right. A test can confirm a bomber deals the damage its data says. It cannot tell me that damage is too much against a factory. That is a judgment call about how the game should feel.
* **The tests** tell me whether the game does what the data says, for every unit, every time the code changes. That is checking, and it should cover everything rather than a sample.

The bugs I found by playing were the visible ones. The ones the tests found were quieter, and probably the bigger group. If a playtest shows you one broken unit, test the whole category.
