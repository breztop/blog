---
title: 'Plotshot: One Beam of Light, Two Jobs'
date: '2026-10-16T23:01:49+08:00'
draft: false
author: 微风中的快乐
description: In my game Plotshot, you route light through a puzzle to activate crystals. Later, the same layout helps defend an outpost.
tags:
- Godot
- Plotshot
- Indie Games
- Puzzle Games
- Tower Defense
categories:
- Development Notes
series:
- Plotshot Devlog
series_no: 1
machineTranslated: true
---

I'd like to introduce the game I'm developing today. **Plotshot**.

Imagine a scene in which there was a gunboard, a few organs and a crystal waiting to be lit. You choose the direction of the launch, the beam follows the route, changes the direction around the corner, separates it at the turn-off and triggers the next chain.

When the last crystal came out, the problem was solved.

This is the Plotshot core game. And recently, I brought this light path machine into a new scene:**Cover the road with a beam of light, block the attack enemy and guard the outpost.**

This one shows you what it looks like. I'll continue to write the development record, pick a specific feature each time, tell me how it works and how I'm adjusting.



* Home page image for Plotshot. The game is still being developed and the image and interface will continue to be adjusted. *

## ♪ 01/ Let a light go where it belongs ♪

The puzzle solving target is direct:**Light all the crystals on the board.**

The cannons were fired in four directions: up, down, left and right. You need to observe the location and direction of the organ and decide where to start first. Every time the chain ends, the next operation is scheduled.

Turner turns the route, splits the light path into the next section. As the level moves forward, colours, switches, transfers and limited ammunition will also be added.

So all we have to do is think about “how to get there” at first, and then we have to think about it: when will this road open? What color does it light the target? What will this launch leave behind the back operation?

I hope there's room for slow observation and experimentation. The game provides an opportunity to undo, reopen and hint; it is found to be in the wrong direction and it can be returned one step and try another.



* This map uses a home-made test board to display three-dimensional organs and interfaces that do not correspond to an official gate. *

At present, the original “start-in” series is available **50 puzzle solving Level**, divided into five chapters, gradually joining the combination of routes, states, sequences and resources.

These bodies are well placed to speak alone. For example, what kind of solution does a diversion and a diversionor bring together a single subject?

## 02 / Set up light path and take it to the outpost field.

The recently added “restoration outpost” main line divides each node into two phases: completion of light path puzzle solving and entry into an independent tower defense battlefield.

The battlefield has its own initial maps and resources. The enemy moves along the road, and you deploy optical equipment on the building grid, allowing the beam to cover the route through them and protect the core of the outpost.

At this point, there is an additional layer of thought about the deployment of the circuits.

Where are the devices in place to take care of a longer road? When the budget is limited, do you want to fill the cannon or turn the existing light path? How do you allocate fire to enemies with different speeds and armor?



:: The first battlefield picture of the “restoration outpost”, showing the sci-fi outpost landscape of this map. *

The first chapter has been configured. **10 two-stage nodes**Each has its own puzzle solving scene and battlefield. This is two sets of content with the first entry 50.

Pre-war deployments, tactical suspensions, speed and inter-wave preparedness already exist in the battlefield. Clicking devices can be adjusted for orientation, movement or recovery, allowing deployment to continue with the situation.



* Device operations menu for the first battle preparation phase. *

This part will continue to grind. I would like to pick a specific battlefield at the end of the day, to complete the process of deploying from the very beginning to the core and to show the reasons for each deployment.

## A world is slowly growing beyond the board.

In addition to the organs, I have continued to add scenes, roles and dramas.

puzzle solving now uses three-dimensional board and organ models; the outpost field is joined by buildings, roads, pipes, entrance markings and core facilities. light path begins with a specific environment: where it comes from, where it goes, and what it lasts.

Roles are also gradually becoming involved. At present, Front Line Support is available in First and Lukawa, providing shield and transferary assistance respectively.

Role-building, introductions and drama reviews are also being produced. The bridging of dramas, role skills and more battlefield artistic performances also need to continue to be sharpened.

I'll tell you about it separately: one talk about a character, or one talk about the scene, so that you can see what's more than what's going on every time you update.

## 04/ Leave room for the player

I also made a local level editor.

You can select the size of the board, place the cannons, crystals and organs, change direction and parameters, save drafts and enter the test game.

Here's a rule I'd like to keep:**The creator needs to personally clear the customs in order to obtain author certification for the current layout.** It also needs to be redacted after the layout has been modified.



*The available local editor image is in a non-verified state. *

It's two very interesting experiences to solve one's own problems and design one's. It appears to be a reasonable route when the organ is placed, and after a real launch, it may reveal a fork that has not been noticed before.

When I introduce the editor later, I want to start with an empty chess board, make a simple question and join the organ gradually, and see how the difficulty is growing.

## 05 / Next, each piece is about to get to the bottom of one thing.

This time, the Plotshot profile will be presented to you: light pathpuzzle solving is the basis for this, the outposting field is expanding the use of this body, and the role, the plot and the editor are gradually being supplemented.

And I'm going to go around the next development record: how an light path is going to form a chain, how a puzzle is going to be designed, how a battlefield is going to fit, and how a new feature has been adjusted from thought to image.

The game is still being developed, and I will continue to share what has already been done and what is being tried.

**If you want to keep your eye on it, which part would you like to see first: organs puzzle solving, outposts tower defense, or do the level by yourself?**

Welcome to the message. Next, we'll start with a specific game.
