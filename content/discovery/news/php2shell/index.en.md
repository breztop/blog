---
title: Why Japan’s Prime Minister Urged Users to Patch PHP
date: '2026-10-22T22:15:21+08:00'
draft: false
author: 微风中的快乐
description: A critical PHP flaw prompted an unusually public warning and a race to ship fixes.
tags:
- PHP
- Security Patches
- Cybersecurity
categories:
- Tech News
cover:
  image: images/1201dbd3db1b09f1.webp
  relative: true
  hiddenInSingle: false
  alt: Why Japan’s Prime Minister Urged Users to Patch PHP
machineTranslated: true
---

A patch in programming language. Why would the Prime Minister of Japan be shocked?

On the evening of 21 October 2026, Prime Minister Takahashi of Japan issued a warning on X urging users to prepare for the emergency security update of PHP and to apply the patch as soon as possible after it was released; if it is difficult to repair it in a timely manner, a temporary suspension of some of the site ' s functions could be considered to reduce the risk. This is the core of current affairs communications reporting.[Source: Current affairs/Nippon.com](https://www.nippon.com/en/news/yjj2026102101249/japan-pm-warns-of-vulnerabilities-in-php-programming-language.html)

The Ministry of Finance of Japan also announced that evening that, in response to the PHP gap, server, the application of restoration procedures, and the temporary suspension of some of the site ' s contents and services, had been urgently checked.[Source: Ministry of Finance, Japan](https://www.mof.go.jp/public_relations/ohter/20261021231537.html)

Please note the details:**Preventive suspension suggests that risk needs to be taken seriously; it does not in itself amount to a website being taken down.**

In the past, it was customary to interpret “updated software” as the daily work of programmers. This night, it became a public infrastructure problem shared by the Government, cloud producers and enterprise management.

The leaks of the two numbered punctures put the same problem in front of the stage:

**Who is paying for this time difference if the aggressor's progress is measured in hours and the upgrading process of an institution is advanced in months?**

* The present document is based on publicly available information available as of 22 October 2026. The events are still evolving; the technical facts, the statements of the parties and the author ' s analysis are described separately in the text. *

## The problem with this is the floor below the site.

PHP is the service-end language on which a large number of websites operate. Applications like WordPress, Drupal and Joomla require bottom PHP environments to interpret and execute codes.

Two of the problems of this emergency rehabilitation are:

| Gaps | Official classification | Key risks |
| --- | --- | --- |
| CVE-2026-109618 | Memory damage due to depletion of memory | Uncompleted initialization data continued to be used after abnormal exit |
| CVE-2026-109619 | Global state left over from the request | Follow-up request to visit the memory of the previous request |

Both official CVSS v4.0 scores**9.2**. PHP The official issued a security update on 21 October, requesting users to upgrade immediately and to include the deployment of Web services such as mod_php, PHP-FPM, php-cgi, FrankenPHP and LiteSpeed.[Source: PHP Official Early Warning and Security Bulletin](https://www.php.net/archive/2026.php#2026-10-21-5)

Remote code execution here, usually short RCE. It can be understood that, when the conditions for use are met, the external attacker can allow server to execute the code that should not have been executed. The attack did not require advance access to the website account; first of all, the Web job process access, and the ability to further control the entire machine depended on conditions such as segregation of access.

The problem with the “bottom gap” is that the business code is carefully written and may also be linked to the operating environment. Neither updating an WordPress plugin nor adding a authentication code to the login page is a substitute for restoring the PHP itself. WordPress Officially stated: This is not an WordPress proprietary gap, nor will it be solved by an WordPress update.[Source: WordPress Security Notices](https://wordpress.org/news/2026/10/critical-php-security-release/)

The dissemination of “seven out of three websites globally are dangerous” and needs to be supplemented with statistical caliber. The data given by W3Techs on 22 October are:**In its web site, which can identify the service-end language, 69.3% use PHP. **This ratio is indicative of the ecological size and cannot be interpreted as saying that 70 per cent of the sites have been lost.[Source: W3Techs day statistics](https://w3techs.com/technologies/details/pl-php)

## The time frame was pulled off. It was much earlier than yesterday's exposure.

![PHP2Shell Event time axis, all precise moments united to Beijing time](images/ef717cd5051cf053.webp)

This is not the two numbers that suddenly came out on 21 October. The public information presents a process from research, coordinated restoration to early disclosure to emergency deployment.

**2024: Early clues emerged. **The PHP Foundation retrace stated that the developers had discovered early signs of this OOM problem when dealing with external audit issues. At that time, no specific exploitation path had been found, and the candidates for restoration involved compatibility, risk of denial of services and ecological expansion, and work had stalled on many occasions.[Source: PHP Foundation Retrieval](https://thephp.foundation/blog/2026/10/21/todays-php-security-release-and-how-were-strengthening-php-security/)

**August 2026: Research into verifiable utilization. **The Foundation stated that Calif and OpenAI reported the underlying causes separately on 11 August; the Wiz published time lines recorded the problems discovered on 19 August and the remote execution subsequently validated and reported to Team PHP on 24 August. These are the research nodes of different teams and cannot be condensed into a single discovery.[Source: Foundation Remuneration](https://thephp.foundation/blog/2026/10/21/todays-php-security-release-and-how-were-strengthening-php-security/)、[Wiz Research time line](https://www.wiz.io/blog/php2shell-php-rce)

**17 October: attempt to attack was traced back. **AWS states that its MadPot honey tank telemetry records showed an attempt to use PHP2Shell four days earlier than public disclosure. At the same time, AWS indicates that technical analysis continues and it is not clear whether these early attempts will succeed in the real system.[Source: AWS Threat Intelligence](https://aws.amazon.com/blogs/security/amazon-threat-intelligence-identifies-php2shell-exploitation-prior-to-public-disclosure-in-madpot/)

**20-21 October: Information flows started. **According to the Foundation, the CVE number was first circulated, the research presentation video was subsequently misissued and the release date of the public version was therefore advanced from 22 to 21 days. 21:41, Beijing Time, Chainguard Early release of a mirror with restorations triggered a coordinated disclosure dispute.[Source: Foundation disclosures](https://thephp.foundation/blog/2026/10/21/todays-php-security-release-and-how-were-strengthening-php-security/)

**21 October at 22:00: coordinated release of the window. **Corresponds to UTC 14:00 Japanese time at 23:00. PHP Release of the restoration version and the parties entering the emergency update phase. The early warning for Japan IPA also indicated the timing of this release in advance.[Source: PHP Bulletin](https://www.php.net/archive/2026.php#2026-10-20-1)、[IPA Early warning](https://www.ipa.go.jp/security/security-alert/2026/pre-alert20261021.html)

**After disclosure: Attacks and defence continue to accelerate. **AWS states that more PoC items of patches appeared within hours of their disclosure and were used almost immediately to attack their sensors; Cloudflare also confirmed that an attack flow and load deformation were observed.[Source: AWS](https://aws.amazon.com/blogs/security/amazon-threat-intelligence-identifies-php2shell-exploitation-prior-to-public-disclosure-in-madpot/)、[Cloudflare](https://blog.cloudflare.com/php-vulnerabilities-waf-protection)

It is therefore necessary to distinguish between three times when to observe such events: when a gap exists, when the researcher proves that it is accessible and when the public knows it. Safe windows have often begun to be shortened before the last point in time.

## Technical principles 03: Why do you become an server entrance when "exit"?

Understand this without having to learn to write PHP. All you need to know is: server assigns memory to the request and cleans it up when it is completed; one job process usually continues to receive the latter request.

Security depends on a simple agreement: data that are not ready cannot be used, and the memory that has been released cannot continue to be trusted.

It was precisely under exceptional circumstances that this agreement was broken.

### First path: Half of the work is done and clean-up procedures are thought to be done.

OOM is memory depletion. PHP Disruption of current operations through mechanisms similar to “emergency jump-out” when some of the disposal paths in the past are under-inside.

Memory damage may occur when internal data are only half initialized at the moment of the jump and subsequently cleaned up and treated as a complete object. Well-constructed requests can bring the procedure to such a dangerous state.

In particular, the official bulletin states that under Apachemod_php, the request failed to be activated and that the attack could be triggered before the operation of the business code. Patches start with an anomaly: direct termination of process when appropriate virtual machine safety points handle soft OOM and reach higher thresholds, avoiding incomplete status from continuing into cleanup paths.[Source: CVE-2026-109618 Official Technical Bulletin](https://github.com/php/php-src/security/advisories/GHSA-w8hw-w9fx-j79w)

It can be assumed that a machine is half-packed and the disassembled person is carrying a list of “completed” machines. The risk arises from a lack of understanding of the state of assembly and clean-up.

### Second path: the last request for a check-out, but the key left the next request.

Another problem arises in cross-request management. The previous request was terminated and the memory was released, but an reference pointing to the memory may still be retained in error, session or other global state.

When the same job process receives the next request, certain operations before initialization visit these legacy reference. This is use-after-free, which is usually translated as "to be used after release".

The official bulletin lists paths involving errors in diagnosis, session upload progress, etc., and is not a single problem that exists only in an session switch. The operation of the condition of generating the legacy state and subsequently consuming it, using the condition of the process reuse, version and configuration of the work.[Source: CVE-2026-109619 Official Technical Bulletin](https://github.com/php/php-src/security/advisories/GHSA-6wmf-4rv5-p3rp)

![Two types of memory security issues and directions for restoration are not actionable.](images/7afabe1632ccc1ea.webp)

Wiz also demonstrated another consequence: there is no need to get code execution first, or to read sensitive data in PHPprocess, such as passwords, tokens and APIkey.[Source: Wiz study](https://www.wiz.io/blog/php2shell-php-rce)

This means that, in addition to being concerned with “server has been implanted”, the defense needs to assess what secrets have been handled in process. Patches can seal holes, and key leaks need to be addressed separately.

## 04:04:04.04:04 "The manager is the easy one to take the wrong side."

**First sentence: “A request for uploading all PHP sites are killed. ”**

The risks are high, but the trigger conditions vary from deployment to deployment. mod_php has a validated path before the application code is executed; process exit behaviour for PHP-FPM is different and cannot be copied from the same start-up attack path. FPM Still needs to be repaired, and some of the paths available involve application implementation phases or specific configurations.[Source: PHP two technical bulletins](https://github.com/php/php-src/security/advisories/GHSA-w8hw-w9fx-j79w)、[Global state announcement](https://github.com/php/php-src/security/advisories/GHSA-6wmf-4rv5-p3rp)

**Inclusion in the scope of the screening does not mean that each configuration can be broken in the same way. **Similarly, two CVEs are not a fixed combination of attacks that must be used sequentially.

**Second sentence: "Operational code triggers before, so WAF is completely useless. ”**

While it is true that inspections in the operation may not be carried out in time, agents or firewalls deployed in front of PHP still have the opportunity to intercept requests. Cloudflare The relevant WAF rules have been deployed and the detection method for combining requests and responding signals is described.

At the same time, it requests the client to continue to repair PHP. The provisional rules would face the risk of load deformation, configuration coverage and circumvention and would not treat a layer of protection as permanent restoration.[Source: Cloudflare Protection statement](https://blog.cloudflare.com/php-vulnerabilities-waf-protection)

**The third sentence: “Close uploading is safe. ”**

PHP The official states explicitly that closing `session.upload_progress.enabled` can block a confirmed session-related path but does not cover other variants. Restarting process after adjusting the configuration; it may be too late to set it in the business script on an ad hoc basis.[Source: PHP Interim Mitigation Description](https://www.php.net/archive/2026.php#2026-10-21-5)

In the face of complex bottom holes, the most dangerous mode of transmission is to package a conditional mitigation measure into an “immunization switch” that does not require certification.

## It's a 05 crisis, and it's a refresher test.

This upstream restoration version is as follows. In the case of subsequent updates, an updated version of the branch containing the restoration should be used.

| The branch in use | This upstream restoration version |
| --- | --- |
| PHP 8.5 | 8.5.12 |
| PHP 8.4 | 8.4.27 |
| PHP 8.3 | 8.3.36 |
| PHP 8.2 | 8.2.35 |

PHP 8.1 and earlier versions have withdrawn from normal upstream support; the minimum source codes of 7.4, 8.0 and 8.1 have been transferred back on this occasion, and the issuer or LTS manufacturer has to confirm whether they provide maintenance packages. PHP 8.2 Support will also end on 31 December 2026, and the team that has just finished the patch should still arrange for a follow-up relocation.[Source: PHP Security Update](https://www.php.net/archive/2026.php#2026-10-21-5)

There's another easy false positive detail:**The base version numbers shown may remain older after the release has been relocated. **For example, the Ubuntu bulletin lists its own revised package version. The release bulletin and the complete package version should be checked to determine whether they are repaired, and not just the upstream version number should be compared with the string.[Source: Ubuntu USN-8948-1](https://ubuntu.com/security/notices/USN-8948-1)

For an institution, the complete action should include:

1. **Finds examples. **An inventory of public access points, containers, management panels, internal tools, and bundled PHP in supplier products.
2. **Applying repairs. **Repair packages confirmed using upstream restoration or distribution versions; packagings need to be reconfigured and deployed.
3. **Replace running old process. **Restart or scroll all PHP jobs process to verify the environment in which the Web requests are actually received. The command line PHP may not be the same as the PHP used on the website.
4. **Identification of services and risks. **Check key operations, unusual logbooks and suspicious behaviour; further investigation when there are indications of intrusion or disclosure and rotation of evidence that may be disclosed.

The above order is based on the public announcement ' s support recommendations, which require a combination of operational and deployment modalities. If repairs cannot be completed immediately, the exposure should be reduced in accordance with official guidelines, and access should be restricted or temporarily suspended if necessary.

It is often these simple moves that make a real difference in terms of loss that can be accomplished in a short time.

## Why would a 06 patch get into a fight?

The point of departure for coordinated disclosure is for the maintainer to be repaired, the distributor to be prepared and the update to be made available to the public at the appointed time. It seeks to obtain a more equitable start-up position for ordinary users.

But when the leaked information spreads ahead of time, contradictions arise.

The Foundation accused Chainguard of breaking the agreement by publicly publishing a mirror containing repairs more than six hours in advance. In their public response, the Chainguard head stated that the decision to provide repairs ahead of time was made against the background of the use of reports and the flow of public information, stating that the goal was to protect users as much as possible. For its part, in the same discussion, the Foundation countered that the coordination cluster reported detection and attempts and did not confirm successful use.[Source: PHP Foundation Statement](https://thephp.foundation/blog/2026/10/21/todays-php-security-release-and-how-were-strengthening-php-security/)、[Dan Lorenc original post and foundation response](https://www.linkedin.com/posts/danlorenc_i-wanted-to-share-what-happened-with-the-share-7518756991520120832-QX2_/)

The risks feared are understandable on both sides: on the one hand, users continue to be exposed, on the other hand, the attackers first understand the gaps in the repair, and on the other side, users are unable to obtain easily installed updates.

By the time this information is closed, these statements alone could not have established that an attack was the direct result of an advance publication. The AWS record attempted on 17 October and mirrored the controversy earlier than 21 years.

My judgement is that future coordination mechanisms should agree in advance on “what to do when the leak or attack occurs”: who is responsible for identifying, who can adjust the timing of the release, which temporary protections are open simultaneously, and how to inform downstream. Otherwise, in the immediate aftermath of a crisis, the parties will have to use the information at their disposal to make their own decisions.

Infrastructure security requires decisions and ecological capacity to act simultaneously.

## The cost of turning old holes into a real threat has changed.

There is also a long-standing clue to the event: AI Auxiliary Research.

Wiz states that forward models help researchers to analyse complex memory states, test and adapt the use chain to make it easier for otherwise difficult research to move forward. It's a description of the tools that the research team uses, and it's not based on it. deduction AI was used in every field attack.[Source: Wiz study note](https://www.wiz.io/blog/php2shell-php-rce)

But it suggests a change:**“It is difficult to use” and it may become increasingly difficult to justify long delays in repair.**

The following is a trend based on this event and is not an official PHP product route.

In the short term, the maintenance team will need to incorporate memory deficiencies, abnormal exits, clean-up sequences and continuous requests into more systematic testing. A normal request to run fast and pass all functional tests does not prove that an abnormal path is safe.

In the medium term, the AI audit requires access to recoverable environments, vague tests and memory error detection tools. The model is responsible for providing clues, people and tools are responsible for validating, collating and reviewing the root causes; otherwise, the increase in the number of reports will only drown the maintainer.

In the long term, a clearer state of lifetime and a stronger isolation is required at the time of operation. For suitable components, memory security language can be assessed, risk sharing reduced, or error work process can be withdrawn more reliably. These relate to performance, expansion compatibility and migration costs and cannot be accomplished by a “full rewriting”.

Future competition will increasingly focus on discovering, validating, repairing and deploying a sufficiently short link.

## 08 Ratings on Japan: Technology powerful countries can't treat “new” as a luxury.

The early warning from the city of Gao is commendable. It helps technical teams to pass on risk to management, making it easier to support out-of-service, hand-held and emergency changes.

But the political dimension also needs to be translated into a day-to-day system.

The digital paradox in Japan is evident from official sources: by the end of March 2026, the standardized migration of local governments had reached a total of 34,366 systems, of which 10,013 or 29.1 per cent were included in a system requiring specific relocation support. The reasons given by the Digital Office include inadequate engineering resources, the complex migration of large machines or customized systems, and the withdrawal of the original vendor and the difficulty of substitute procurement.[Source: Japanese Digital Hall](https://www.digital.go.jp/policies/local_governments)

**This set of figures does not represent the use of PHP for these systems, nor does it allow for the calculation of the victim side of this bug. **It suggests that new technologies are put into practice and often stuck outside the software.

My criticism of this phenomenon is clear: an institution can have advanced technological research or can announce digital projects on an ongoing basis; and technological gains can hardly be translated into service capabilities if the daily system still lacks updated budgets, migration and alternative suppliers.

If a system can only be modified by the original contractor, if dependence is not clear before upgrading and the procurement contract does not require suppliers to maintain it on a continuous basis, then “operating” can only mean that it is not stopped today and that it can withstand change tomorrow.

To treat non-update as conservative would be to leave the risk to the future. When the leaks become public, the account will suddenly expire.

However, the PHP gap affects global ecology, and the use of PHP alone does not prove technological backwardness. A mature technology that is maintained on a continuous basis can be a reasonable choice. Japan is also promoting standardization with the Government, and the question is whether the migration challenge can be addressed on a sustainable basis.

**The measurement of technological progress should be based on the availability of a new capability for day-to-day operations and the safe exit of the old system.**

The ability of organizations to promote a round of conventional security renewals, each with a public voice at the highest level, is worth reviewing. This criticism also applies to any Government and enterprise.

## What should be done first, when the Government promotes innovation?

![Suggested road map from emergency patches to continuous update of capacity, time frame suggested by author](images/29009bc59060428e.webp)

The following is a suggested line, with a time frame to describe the sequences, and not a plan to which any Government has committed itself.

**Phase I: Identification of reliance and responsibility.**

The public system should have a list of software assets that record the hours of operation, the framework, key reliance, the duration of support and the person responsible for updating. The information can be managed according to authority, but the authorities cannot wait until early warning to begin to question, step by step, whether we use PHP.

The list also includes hosting services and outsourced products. The purchase of services can be a part of the operation, and the border of responsibility still needs to be clarified.

**Phase II: A delivery formula for the system that can be continuously updated.**

Procurement acceptance and inspection should examine the ability to double-build, automate regression testing, greyscale deployment, backup recovery and rollback, and incorporate high-risk gap response timelines into the contract. For old systems that require extensions, the source, cost and duration of withdrawal should be indicated.

Emergency rehabilitation also requires a pre-authorized process. Each emergency change is re-examining and lengthy, and the technical team is struggling to catch up with automated attacks.

**Phase III: Accumulation of capacity with small-scale migration.**

Gradually clear functional boundaries, interfaces and data formats and prioritize replacement of high exposures, discontinuation of support, and unmaintainability. Let business people and engineers decide jointly on the sequence of relocations to reduce the risk of failure to re-establish the entire system once and for all.

Government clouds, containers and hosting services can provide tools, but the effects are tested by the speed of renewal, recovery time, total cost and user experience. The Digital Office itself acknowledges that some of the optimized local systems may still face rising costs as they migrate to government clouds.[Source: Digital Hall Government Cloud Description](https://www.digital.go.jp/policies/local_governments)

**Phase IV: Integration of open source maintenance into public infrastructure inputs.**

The open source components on which public services depend require long-term audit, repair, maintenance construction and publication. The Government can fund audits and maintenance of posts, support responsible gap studies and give professional defenders time to deal with complex root causes.

The AI tool may also have access to this link, but it should be coupled with environmental verification, engineering talent and clear responsibilities. The purchase of a model account does not automatically result in a security system.

Assessment Indicators of innovation, which can be more specific: How many softwares are available to stop support? How long does the key patch cover on average? How long will the system be restored? Are the data easily migrated? Can a change of supplier be done?

These figures allow the “digital transformation” to be tested on a continuous basis.

The most practical reminder of the PHP crisis is:**Technological advances need to be sustained. A system that can be repaired at any time, upgraded smoothly and withdrawn if necessary will be able to take over the next innovation.**

An open warning from the Prime Minister of Japan could facilitate a one-night emergency response. What really should be left behind is the ability to act in a timely manner, without waiting for a shout.

---

*Information note: Technical judgement is preferred to PHP official bulletins, official GitHub safety statements and issue notices; attack observations are indicated to the reporting party; the Government of Japan should use official notices and press reports. This document does not treat the number of scans as lost, nor does it use estimates such as “5.1 million affected” without a reliable calibre. The cover is a conceptual illustration generated by AI, and the timeline and road map are based on the information listed. *
