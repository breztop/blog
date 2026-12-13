---
title: Why Engineers Who Understand the Black Box Matter More in the Age of AI
date: '2026-11-12T22:55:23+08:00'
draft: false
author: 微风中的快乐
description: AI puts results within reach while hiding more of the work. Who will know what to check when something goes wrong?
tags:
- Software Engineering
- Explainability
- Automation
categories:
- AI Perspectives
cover:
  image: images/323089b07a9e4a8a.webp
  relative: true
  hiddenInSingle: false
  alt: Why Engineers Who Understand the Black Box Matter More in the Age of AI
machineTranslated: true
---

In the past, to make computers do something, you have to learn how to operate.

Later, the software turned complex steps into buttons. And then then, AI lets you skip the search for the buttons: say, "Help me do it," and it starts generating, calling, modifying, and finally giving you a result.

More and more people have been able to do what in the past required professional training.

At the same time, another change has occurred:**We are getting results that are becoming easier and less and less understood.**

Until the results went wrong.

## I. What is black box? Turns out, process hides.

black box refers to a system where input and output are clearly visible and intermediate processes are hidden or complex to understand and explain.

You press the switch and the lights are on. For people who are only familiar with the switch operation, the line behind the switch is an black box.

You point the payment in the shopping software and the order becomes "pay success." The details of which services the request was made, how the data were stored and how to try again after failure are hidden behind the payment button.

**Users only need to have access to the interfaces to acquire the capabilities provided by the system. The complex internal processes are carried out by the system.**

The same system is black box for ordinary users, and the engineers who maintain it can see more internal processes. The transparency of black box is related to the location of the user and the information available.

The spread of modern technology depends to a large extent on this kind of envelope.

We put the complex issues that have been resolved into a box, providing a stable interface, and allowing those who will follow to continue to work on it.

The more the boxes are folded, the more the applicable conditions for each layer are more and more easily ignored.

## Two, AI adds a layer to black box and makes it more difficult to detect.

You used to use software to see at least some of the steps you've taken: selecting documents, filling in parameters, clicking on execution.

Now, you can just say, "Help me to sort this out, make a website, and then deploy. ”

When an AI tool is able to call on other tools, needs understanding, code writing, reliance on selection and deployment operations may occur behind the same dialogue. The user exposure process was further compressed.

At the same time, large language model itself has internal mechanisms that are difficult to explain. It is also difficult to tell the structure of the model, to get the weight of it, and why this time the input was finally answered.

Anthropic When presenting the explanatory study of models in 2025, it was clearly recognized that researchers still lacked understanding of how the models fulfilled many of their tasks; their methods of analysis also captured only part of the calculation process.[Study note: internal mechanism to track large language model](https://www.anthropic.com/research/tracing-thoughts-language-model)

So, AI brings two stacked distances:**We are further away from the actual implementation process, and the basis for the models to generate answers is also hidden in complex statistical calculations.**

Even more subtle, AI is very good at explaining.

It'll tell you, "I've considered the anomaly. "This is designed to improve performance. ”

Another Anthropic study examines how these tips affect the answer by providing answers to the model. In some of the responses to the experiment, a reminder was used, and the reasoning in the presentation omitted this basis.[Study note: The faithfulness of the reasoning process](https://www.anthropic.com/research/reasoning-models-dont-say-think)

A black box that can easily explain itself can easily be assumed that the box has opened.

## III. The number of people dealing with bottom-level interactions will be decreasing.

For those who use the site, the bottom line may be the interface and the database; for those who write the code, it may be the network, the operating system and the hardware.

After AI has taken over one type of operation, the need for hand-hand operations to complete this part of the work has decreased.

In the past, a manual configuration environment was required to become a natural language directive; in the past, it was necessary to check the interfaces of the document integration to become automatically generated calls; and in the past it was necessary for routine code to be written line by line to become confirmation and acceptance.

This is the natural change in the division of labour following the efficiency of the tools.

An increasing number of users will remain at the demand and outcome levels, with only a few dealing with mechanisms and anomalies for realization.

It is more important to note the path of learning.

Many people used to understand the system over time through an overstatement, log check and configuration. AI took over these operations and also took up the opportunity to build on the ground-level experience in practice.

Where are the people who will be able to cope with complex failures in the future if the team keeps only “talking about needs” and “see results”?

## The less people need to open the box, the more people need to be able to open it.

Suppose you let AI write a refund feature.

During normal testing, users order a refund and the system returns a refund. Page displays normal and interfaces are returned successfully.

In one case, the network fluctuated and the request was processed and the response was lost in transit. The caller thought it had failed and tried again.

How many times will the same refund be executed?

This requires an understanding of a specific mechanism:**Equivalence, i.e., whether duplication of requests can be avoided to produce operational results when the same request arrives.**

Going forward, it is also to see how the system identifies the same operation, how duplicate requests are stopped when they are sidelined and how the records of refunds are aligned with the actual results of implementation.

Once the process is running, it will also be necessary to validate the re-testing and parallel development of the scene on a case-by-case basis with codes, logs and tests.

A person who knows the bottom is worth here: he knows what must be asked and where to find evidence.

In general, this capability is hidden in the steady operation of the system.

However, when an anomaly occurs, the cost of a failure is determined directly by the determination of the level of error, how much data will be affected and how it will be restored.

**The importance of this capability is reflected in the judgement of the critical moment: to find the reasons, to control the impact and to get the system back to work.**

AI is entering an increasing number of workflows. The opportunities for hands-on operations and exercises have been reduced, and the number and coverage of black box have continued to expand. Those who are able to reach into and explain the mechanisms will have more critical responsibilities.

## When everyone gets an answer, who will judge the reliability of the answer?

AI will make many complex operations simple, and it will allow a lot of bottom detail to exit most people from their daily horizons.

The number of people dealing with conventional interactions is reduced and the number of people who can produce results increases.

At the same time, we will rely more on those who understand the mechanisms, are able to verify the results and take over in the event of an anomaly.

When needed, they were able to “complete” and continue to ask:

Done what? On what basis? Under what conditions? If it's wrong, how do you find it and how do you recover?

**More and more people have direct access to black box, and those who can open it and see the internal mechanisms will become more and more important.**
