---
title: How Israeli Spyware Hides in Everyday Advertising
date: '2026-11-19T23:55:05+08:00'
draft: false
author: 微风中的快乐
description: How an ordinary advertising delivery system can become a channel for spyware.
tags:
- Spyware
- Digital Advertising
- Cybersecurity
categories:
- Tech News
cover:
  image: images/6372dbdbed17267f.webp
  relative: true
  hiddenInSingle: false
  alt: How Israeli Spyware Hides in Everyday Advertising
machineTranslated: true
---

The target opened the web page, the ads on the page were loaded and the spy software attack started.

The Israeli company Discover-Tech has used advertising as a route to attack. It uses the advertising system to identify the target device and then sends the attack code to the browser of the device. The whole process was hidden in a regular advertising show.

On October 15, 2026, the Citizen Laboratory of Toronto University issued an investigation report calling the attack AdFection. For the first time, researchers confirmed with public technical evidence the true case of zero-click spy software delivered through targeted advertising.

The scheme uses networks already developed in the advertising industry.

Press websites are usually opened and mobile phone applications are used, and advertising slots on the page are requested for advertising platforms. When the advertisers receive the relevant information, they automatically bid, and the party who competes for it sends its advertisement to the screen. This process can be completed within one second.

The request was accompanied by the equipment's advertising logo, browser Cookie, IP addresses and equipment features. This information helps the advertising system to recognize the device, link access records on different pages and decide what to put to it.

Discover-Tech uses these markings to target a large number of advertising requests. The target was replaced by a website or another application connected to the advertising network was still given the opportunity to be recognized at the time of the advertisement.

The same article, the same advertising position, and the content that different people see can be selected by the system. The functions familiar to the advertising industry have also been used to select targets.

Discover-Tech is responsible for connecting advertising platforms with spy software companies. It has a platform called Controlium that allows clients to target and send malicious content to the specified device, based on advertising labels, browser numbers and IP addresses.

When the advertisement is loaded, the code will contact Discover-Tech for server and submit information such as the device identification. server Once the target has been identified, it will be possible to return the following attack code. The advertisements seen by ordinary visitors are shown as usual.

The ad itself can carry the code running in the browser. Using this, the attackers turned the advertising into an entry point to the code. On target devices with exploitable loopholes, advertising displays trigger infection and further install spy software.

What researchers call "zero clicks", which means that the attack is automatic with the loading of the ad. Targets view the pages as usual and the code is already running behind them. Some of the advertisements are also loaded on the backstage, and attacks can follow this process.

Al Jazeera has been subjected to such attacks.

In the records of the attacks in 2024 and 2025, citizen laboratories found at least 45 Al Jazeera equipment targeted. Researchers saw from the web logs that the infected device first contacted the Discover-Tech advertising infrastructure and then accessed the Candiru equipment to validate server and finally communicate with the spy software control server.

Al-Jazeera has also extracted malicious procedures from an infected device. Researchers analyse program features and control server, linking them to Candiru spy software. Candiru also originated in Israel and was later renamed IntegrityLabs.

Discover-Tech has a very high advertising flow. Researchers analysed nearly 4 billion advertising bids between March and June 2026 and found that their advertisements appeared on over 120,000 websites and over 70,000 mobile phone applications, covering a number of countries.

The company also appeared on the list of certifications, approvals for Google and IABEurope and placed content in advertising systems such as Google, Yandex and Beeswax. The status of a supplier in the advertising industry to enable it to access websites and applications that are used daily.

It also uses the framework within which the advertising industry in Europe deals with privacy consent. The privacy options on the website send a signal of consent to the advertising provider, and Discover-Tech has been accessed as an authorized supplier. Researchers have found in their codes the functionality to handle these signals.

The research team informed the relevant platforms of the findings. Google and IABEurope removed Discover-Tech from the list of suppliers in the first half of October 2026. Beeswax removes its advertising buying rights, Vungle suspends access, Eskimi disables related accounts and domain name.

Citizen Laboratories recommend that advertising and tracking requests be intercepted on browsers and web portals. Credible advertising interception plugs, browsers with anti-tracking features, and advertising filters for routers or agency gateways can reduce the chances that the attack code will reach the equipment through advertising.

This post is based on articles from CoryDoctorow and citizen laboratory surveys.

Original text:[Israeli ad-tech company was a delivery system for “mercenary spyware” — Cory Doctorow / Pluralistic](https://pluralistic.net/2026/10/17/mercenary-spyware/#discover-tech)(as used in original) [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) Permits).

Investigation reports:[Exposing AdFection — The Citizen Lab](https://citizenlab.ca/research/how-discover-tech-turned-targeted-ads-into-a-pipeline-for-spyware/)
