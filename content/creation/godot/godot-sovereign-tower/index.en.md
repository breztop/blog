---
title: 'Made with Godot: An Interview with the Team Behind Sovereign Tower'
date: '2026-11-07T21:53:24+08:00'
draft: false
author: Hugo Locurcio
description: A conversation about building Sovereign Tower, its characters and its world in Godot.
tags:
- Godot
- Indie Games
- Developer Interviews
categories:
- Indie Games
cover:
  image: images/1aff7e595ef3f54e.webp
  relative: true
  hiddenInSingle: false
  alt: 'Made with Godot: An Interview with the Team Behind Sovereign Tower'
machineTranslated: true
---

Original author: Hugo Locurcio
Published on 6 November 2026

Today, from [Wild Wits Games](https://wildwits.games) Paul Mozet and Lisa Garnier will share their experiences with the use of Godot to develop the new Sovereign Tower. Paul is the host of the game and Lisa is responsible for narrative design and technical art.

The Tower of Kings is a game played by a well-intended character centred on the management of the round-table knight. You need to recruit eccentric knights, assign tasks, reconcile their respective tempers with their self-esteem, and determine the destiny of the Kingdom step by step. Game already in [Steam](https://store.steampowered.com/app/4113940/Sovereign_Tower/) Uproll to support Windows and Linux.

[Watch video games](https://www.youtube.com/watch?v=aAz_CooIugY)

## Can I have a brief introduction to your game?

**Paul Mozet (Main Programr):**The Tower of Kings is the management of RPG by a round-table knight who is predominantly narrative. You have assumed the role of a new monarch, recruiting knights to join the round table and sending them to all parts of the Kingdom to deal with the claims of the people and other county representatives who have come to visit. At the same time, you have to take care of the tempers and self-esteem of these strange players.

If something goes wrong, you can go back to the past with the powers of the devil in the tower and try it in a different way!

![A screenshot of the King's Tower.](images/d7882494f3176070.webp)

## How did you guys start playing? How did you become a full-time developer?

**Paul:**In 2021, I was still studying computer science. A composer friend Pierrick Veillerobe encouraged me to join him in the Ludum Dare time-limited game creation (Game Jam). I loved that experience, and we participated several times together in the following year.

I had the opportunity to meet the founders of Wild Wits Gomes, Corto and François. In 2022, they put me in the studio and gave me a two-month program development internship for the first game of the studio, Aetheris. The internship went well, and they then gave me a full-time programmer position, which I accepted immediately.

**Lisa Garnier (narrative design, technical art):**I started exploring interactive media when I went to art colleges, and graduated in 2020. And then I turned to computer studies, hoping for more technical skills. Like Paul, I've been on a train for months, then officially joined the team in 2023.

In the previous Aetheris and CrownGambit projects, I was in charge of technical art. This job suits me, because I have both an artistic and a computer background. The Tower of Kings was my first time as a narrative designer, and that's what I've always wanted to do!

## What are the greatest challenges in the development process? How did you solve this?

**Paul:**I think first of all about the time-retroactivity mechanism. Each cruise cycle requires two files, one for the morning and one for the afternoon, and these files record the status of all previous periods.

When the use of the powers of the devil returns to the past, the monarch retains all the information that has been obtained and therefore the archives have to deal with this part of the memory. Plus hundreds of narrative variables and tasks, and more than 100 characters, it's a hotbed of bug!

In order to address this problem, we have tried to break down all the data that need to be stored in order to have accurate control and have done a great deal of testing. There were still some problems that were missing at the time of the sale, and we are in the process of repairing them as soon as possible.

**Lisa:**One of the greatest challenges in terms of storytelling is controlling text volume and budget so that content size remains affordable.

A large part of the fun and the value of repeating the play of the King's Tower comes from the different directions that arise from the combination of stories and time-retroactivity mechanisms. We always want to do these branches more fully and to make the experience more interesting and consistent. The workload would be too heavy to add a new retrospective option to each fine interaction.

The cost of localizing the game is high. For small studios like ours, every word is about cost. We have spent a long time discussing and developing the main lines. After most of the content is written, the additional part has to be deleted: some changes are removed here, some ideas are withdrawn and adjustments are kept to the minimum extent that they affect the player ' s experience.

This process needs to be repeated. There were a few times of stress during the production, and we were really worried about leaving behind a lot of storytelling.

![The Tower of Kings.](images/8b40e355479d410d.webp)

## How did the time-retroactivity design come about? What changes have been made to the iterative and trial testing?

**Paul:**The time-retroactivity mechanism was established at an early stage of project conception. We would like to encourage players to explore the different narrative options offered by the game, so that they can play again immediately after the first customs clearance.

We've done a restatement game like CrownGambit before, so we know that giving players an incentive to explore different routes in depth will enrich the experience. As for the rest of the core play cycle, the changes have been relatively minor from the initial conception to later.

Tests help us to discover and add many functions that improve our operational experience. There are also functions that the players ask for, and we're going to add to the game after the sale.

We didn't hear about the Dispatch project when we started developing the King's Tower. And then Dispatch came out, and we rethought a few designs. The most typical example is the Knights ' hierarchy and experience system: after playing Dispatch, we feel that this system has to be added. We have also adapted the Knight's labelling system to make it easier to understand.

## How did the characters in the game come out? Where's the inspiration? What does character white write?

**Lisa:**The visual design of the role often starts with our art and creative director Gobert. His ideas were extraordinary, and he was always able to come up with concepts that were very clear and that he was eager to continue to explore.

Some of them are miraculous, such as the Wolverine Knight Rufus inspired by the “Heverdan Beast” and the Manfish Knight Ligia; and others with exaggerated irony, such as working-class Oliver and the unbearable rich Gwendan.

His inspiration comes from a wide variety of sources, and the medieval wonders, popular cultures and the legend of King Arthur, which are also important features of our fantasy world. Visual thinking often takes shape with the type of personality we want to explore, such as shy people, powerful people, cursed people, etc.

In the early stages of development, we built a large, collaborative whiteboard that put all the ideas on it. It's like a huge inspiration board, and it can be drawn from every role when it's fine-tuned.

We hope that each role will have a clear and visible prototype, a bit like the one in the Reversal Judgement: each individual has a unique personality and a small habit.

The entire process needs to be closely coordinated. Some actors are clear from the outset, while others require more discussion and grinding, so that the shape and shape of the person fit into the design.

When a character is clear and clear, it's usually easy to write a dialogue and it's fun! It is also very helpful to create a unique way of speaking and a small habit for everyone. These features provide a clear direction for writing, and the characters' own voices will naturally move forward with words.

We've been through several rounds of revision to put the quality in place. It is a particularly pleasant thing to keep these players alive, as the process has been smooth.

## Player Assessment regularly praises the art style of the game. How do you handle art resource processes in Godot? Any suggestions for improvement?

**Lisa:**A resource that is easier to access, like character drawings, Gobert will upload directly to our code warehouse and update it in Godot when needed. More complex access work, especially the UI element, is taken over by Paul or by me.

The Godot scenario system makes the organization and access of resources easy. Gobert is flexible enough to adjust itself to the visual grinding phase. He can make a direct video of the game, and small changes can be done on his own.

This process is well suited to our needs, to our intuitive view and to the size of the project.

![A screenshot of the King's Tower 3](images/bed7ee20f72787b9.webp)

## How do you make scenes and UI animations with Godot? How's the animation system working? Any ideas for improvement?

**Lisa:**We'll use both `AnimationPlayer` and `Tween` as much as we need to do. I think both systems are perfect and intuitive. I've always liked to write a little Tween with a moving bump curve.

Animation of the UI node was a bit tricky. The UI layout system strictly binds nodes to change and often requires a bending of animated drawings.

Godot 4.7 This is easier when a transposition (transform offsets) is introduced. Now, it is more direct to make a short transitional animation for the UI element.

## How do you know about Godot? Why did you choose to develop it?

**Paul:**In about 2020, I started developing Unity learning games, mainly following the Brackeys curriculum. Later on, when I was in GameJam, I saw a lot of games made of Godot, which led to the knowledge of the engine and the understanding that was there.

What really turned me to Godot was that Wild Wits was using it to develop Aetheris. I can say that I started using Godot for a job. It's kind of rare in 2022!

**Lisa:**I was first exposed to Godot when I was a computer major and then used it in school GameJam. I felt intuitive at first hand, and GDScript was easy to learn. And that silly little robot symbol of it attracted me.

![A screenshot of the King's Tower.](images/f7eb5be8455cdf55.webp)

## Where do you like Godot?

**Paul:**It's easy to use, it's open source, and we have the work that we make with it. But my favorite is still the community around Godot.

When I started using Unity, I saw so many creators producing a curriculum, and the forum was very active, and I especially liked that atmosphere. Now, I feel this energy again in the Godot community.

I love the engine: it's made by communities, it's easy for newcomers and it's good for professional developers.

**Lisa:**It's open source and it's really easy to do it!

## What functions do you want Godot to add when developing this game?

**Paul:**I am also thinking of a function of Unity: to open multiple file system panels and checker tabs simultaneously and lock them. I hope one day Godot will be supportive!

## What do you suggest to the developers who have just come into the business and want to play?

**Paul:**First, try to attend GameJam at least once. itch.io has almost weekly online activities. One time, you're going to face challenges in the development of games, especially how to really finish a project. It's a good way to decide if you like the game.

Secondly, when an opportunity comes up that deserves serious consideration, be brave enough to seize it and overcome the feeling that “it is not enough of itself”. The game industry is currently in a difficult position, requiring skills and luck to find a place in it. I'm lucky. The opportunity was thus seized, provided that its financial situation could be sustained.

Moreover, if you want to play independent games, you have to accept the simultaneous assumption of different areas of work. Four or five people do a game together, and each needs to do a few jobs. To try to become the person needed for the project and to expand competencies beyond academic specializations.

**Lisa:**I encourage you to take a little risk and try something bold. At times when creativity works best, even we are surprised.

As Paul says, GameJam is an excellent opportunity to experiment. To make good use of these opportunities and occasionally to get yourself out of comfort areas and to broaden the sources of inspiration and reference work. The last thing you make might be a mark that really belongs to you.

![The Tower of Kings.](images/cbfa483e01e55b97.webp)

---

Thank you very much for taking the time of Paul and Lisa to answer these questions and looking forward to seeing your next new work with Godot!

If you want to experience the Tower of Kings, you can go. [Steam Shop Page](https://store.steampowered.com/app/4113940/Sovereign_Tower/), the game supports Windows and Linux.

---

Original text:[Godot Showcase - Sovereign Tower](https://godotengine.org/article/godot-showcase-sovereign-tower/)

[Original permission](LICENSE-source.txt)
