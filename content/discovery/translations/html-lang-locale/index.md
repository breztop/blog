---
title: HTML 冷知识：为什么一边写 en-GB，另一边写 en_GB？
date: '2026-12-15T23:09:26+08:00'
draft: false
author: Terence Eden
description: 同样是英式英语，HTML 的 lang 用连字符，Open Graph 的 og:locale 却用下划线。这个差别从哪儿来？
tags:
- HTML
- 国际化
- Open Graph
categories:
- 译文
cover:
  image: images/03416d61a5010cc2.webp
  relative: true
  hiddenInSingle: false
  alt: HTML 冷知识：为什么一边写 en-GB，另一边写 en_GB？
---

给喜欢钻研 HTML 的朋友们出一道有趣的历史谜题。

大多数网站用 `lang` 属性声明网页使用的语言。

```html
<html lang="en-GB">
```

可在 `<meta>` 元素里，你经常会看到这样的写法。

```html
<meta content="en_GB" property="og:locale">
```

怎么到了这里，连字符就换成了下划线？

## 语言到底是什么？

先看看 HTML 规范怎么定义 `lang` 属性。

> `lang` 属性指定元素内容所用的主要语言。元素的属性值中如果含有文本，这些文本的主要语言也由它指定。该属性的值必须是有效的 BCP 47 语言标签。
>
> —— HTML 规范 §3.2.6.2《lang 和 xml:lang 属性》

好，那什么样的语言标签才符合 BCP 47？

> 语言标签只允许使用 A–Z、a–z、0–9 和连字符兼减号（HYPHEN-MINUS，%x2D）。
>
> —— BCP 47 第 6 节《字符集注意事项》

比如，`en` 表示英语，`en-GB` 表示英式英语，`en-CA` 表示加拿大英语。后两种写法都用连字符隔开语言和地区。

## 还有什么地方需要把语言标得这么细？

在 HTML 里，语言标签还有别的用法。比如你把网页分享到社交平台或聊天软件时，想让对方看到一张小小的预览卡片，就可以用开放图谱协议（Open Graph Protocol，简称 OGP）。

> `og:locale` 指定这组标签使用的区域设置。格式为 `language_TERRITORY`，默认值为 `en_US`。
>
> ——《开放图谱协议》“可选元数据”

（美式霸权万岁！）

协议给了这样一个例子。

```html
<meta
   property="og:description"
   content="Sean Connery found fame and fortune as the suave, sophisticated British agent, James Bond." />
<meta
   property="og:locale"
   content="en_GB" />
```

这里标成英式英语的是**这组标签里的文字**。至于网页正文，你完全可以用日语来写，再用切罗基语写 OGP 标签。

这下我有两个问题了。

1. 为什么不用 `lang` 属性？
2. 为什么要用下划线，连字符哪儿不好了？

比如，下面这段 HTML 完全合法。

```html
<meta
   property="og:site_name" content="Les Misérables"
   lang="fr">
<meta
   property="og:description"
   content="A book by Victor Hugo."
   lang="en-GB">
```

这段代码说，网站名是法语，简介是英式英语。HTML 解析器处理起来毫无问题。

## OGP 到底怎么回事？

我以前就吐槽过，开放图谱协议的开发早就停摆了。负责这套协议的 Facebook 最近重新开放了 GitHub 仓库，结果只是为了加一个还在提案阶段的标签。讨论区里全是垃圾信息。

找不到协议的演变记录，也没人解释当初为什么这么设计。只剩下 Facebook 的一道圣旨。

我能找到的最好线索，是一份拉取请求（Pull Request）。它引用了 Facebook 的一份区域设置清单，可那个页面早就失效了。

Facebook 虽然删了那一页，那套写法却活了下来！翻翻嵌入帖子的开发文档，里面有这么一段。

> 加载 SDK 时，请修改 `js.src` 的值，换成你要使用的区域设置。把 `en_US` 替换成相应的值，例如法国法语就填 `fr_FR`。
>
> `https://connect.facebook.net/fr_FR/sdk.js`

看到这里，我想我找到答案了。它一直就藏在问题里。

**语言（language）和区域设置（locale）是两回事。**

语言标签告诉你文字用的是哪种语言。区域设置还能告诉你用户的偏好。

> 区域设置由语言、地区和字符编码集组合而成，用来标识一组语言习惯。其中包括字符的排序规则、大小写转换和字符分类，消息目录所用的语言，日期与时间的表示方式，货币符号以及数字的写法。
>
> —— IBM《理解区域设置》

看到 `10/08/12`，你知道它指的是 8 月 10 日，还是 10 月 8 日吗？

看到标价 `5.99`，你知道是马克、日元、美元，还是英镑吗？

我想，知道区域设置就能判断出来。所以，有时候区域设置比单独一个语言标签更有用。

## 好吧，那为什么用下划线？

据我能查到的资料，POSIX 通过 ISO/IEC 15897 把这套写法定了下来。它沿用了好几项更早的标准。至于那些标准当初怎么就挑中了下划线，我也没查出来。

放各位回去忙正事之前，我还有最后一个问题。

## OGP 里真的用得上区域设置吗？

OGP 定义了好几种数据类型。日期一律用 ISO 8601 格式，省得猜哪个是月、哪个是日。至于布尔值、字符串和枚举值，我也想不出区域设置能帮上什么忙。

新加的支付属性呢？显示币种的时候，区域设置也许能派上用场。可规范里已经写了这么一条。

> `payment:currency`，字符串，表示这笔付款所用货币的 ISO 4217 代码。

我能想到的只剩数字了。各地用来分隔千位和标记小数点的符号各有不同。根据网页面向的读者，把数字显示成 `5,99` 或 `10.000,32`，也许还有点用。

要是 Facebook 还有兴趣维护 OGP，我倒想请他们考虑弃用 `og:locale`，让大家直接在各个 `<meta>` 元素上用 `lang` 标明语言。

好了，语言和区域设置是两回事，连字符和下划线是两回事，Facebook 的一条建议和一份有人持续维护的标准，也是两回事。

行了，为了弄明白一条小横线，我这一路扯得够远了。我记得自己好像还有件正事要干……哦！对了！

欢迎来到 HTMHell 🎅

[原文：Terence Eden · HTML esoterica - en-GB vs en_GB](https://www.htmhell.dev/adventcalendar/2026/1/)
