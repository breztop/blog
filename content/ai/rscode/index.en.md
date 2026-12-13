---
title: Is Code Dead? An AI Rewrite of VS Code in 19 Days
date: '2026-12-14T21:48:43+08:00'
draft: false
author: 微风中的快乐
description: One developer spent about $10,000 and 18.7 billion tokens on an experiment in rewriting VS Code.
tags:
- AI Coding
- VS Code
- Rust
categories:
- AI Perspectives
cover:
  image: images/757bbcb8e5de4045.webp
  relative: true
  hiddenInSingle: false
  alt: Is Code Dead? An AI Rewrite of VS Code in 19 Days
---

One developer spent about $10,000 and 18.7 billion tokens getting AI to rewrite VS Code. There’s a link to the project at the end.

Here’s the part I love. He used AI to build a code editor with all the AI features stripped out.

**The whole thing took just 19 days.**

## 1. Rewriting VS Code in 19 days

An intriguing open source project called RSCode recently turned up on GitHub.

The developer rebuilt VS Code’s core features in Rust and GPUI. Out went Electron, telemetry, Microsoft services and built-in AI. The familiar controls and extension compatibility stayed.

According to the project README, the work took 145,000 model calls across 1,997 agent sessions. The estimated model bill came to $10,434.

It already runs on Windows, macOS and Linux.

## 2. Faster than the original

Here are the developer’s results on an M1 Max.

| Metric | VS Code | Zed | RSCode |
| --- | ---: | ---: | ---: |
| Time to open a window | 1.10s | 1.07s | 0.83s |
| Time for CPU use to settle | 12.6s | 2.7s | 1.9s |
| Peak memory | 1153MiB | 326MiB | 199MiB |
| Memory after 90 seconds | 747MiB | 185MiB | 176MiB |
| Time to quit | 0.98s | 0.35s | 0.14s |

**Peak memory fell by 82.7%.** On these measures it even beat Zed, another Rust editor famous for its speed.

## 3. A win for Rust? Look what AI just did

I can already hear people singing the praises of Rust again.

What caught my attention was the almost frightening amount of software engineering AI can already handle.

Rust does happen to be a great fit for AI coding.

Human developers have long complained about the compiler’s strictness. Ownership, borrow checking and lifetimes all take time to get right.

For AI, those constraints are an advantage.

It can generate code, compile it, read the errors, make changes and repeat. The Rust compiler catches a lot of memory safety and type errors along the way.

**People get tired of revising the same code over and over. AI just burns through more tokens.**

## 4. Vendors that sell software alone are doomed

If one person can rebuild the core of VS Code in 19 days for $10,000, how much technical protection do ordinary office suites, management systems and bookkeeping apps have left?

What happens if AI gets ten times better and costs a tenth as much?

People could generate their own software to fit their needs.

No ads, no bloat. Even the interface could look exactly the way they like it.

More and more businesses will deliver what they do as a service.

Many vendors may eventually supply only an API. The customer’s AI can generate the entire client.

**Code keeps getting cheaper. The lasting business advantages will be computing power, data, resources and the ability to keep a service running.**

## 5. My prediction from here on out — at least 80% of software developers face unemployment

![](images/b3547fb8388c14f1.webp)

At the current pace of AI development, I think at least 80% of people working in software development will face unemployment.

A project that once took a dozen people can now be done by two or three engineers who understand the whole system, working with a lot of AI agents.

A programmer’s toughest competitor used to be a better programmer.

Now it looks like an ordinary person with a generous token budget who knows what they want. In the end, the most important skill may be putting it into words.

**Code is dead. Long live software!**

Project — [github.com/rokartur/rscode](https://github.com/rokartur/rscode)
