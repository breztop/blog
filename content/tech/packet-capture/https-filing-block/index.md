---
title: 为什么 HTTPS 会被阻拦
date: '2026-11-01T21:34:05+08:00'
draft: false
author: 微风中的快乐
description: 记录排查 HTTPS 连接重置的过程：从浏览器和客户端的访问差异查到 ClientHello，通过改 SNI、删扩展、加 padding 和分批发送，找出阻断条件，并解释为什么显示不出备案提示页。
tags:
- HTTPS
- TLS
- 网络拦截
- 网站备案
categories:
- 计算机网络
cover:
  image: images/e3998ce4a526c56b.webp
  relative: true
  hiddenInSingle: false
  alt: 为什么 HTTPS 会被阻拦
series:
- 网络抓包实战
series_no: 3
---

今天查了一下，HTTPS 网站为什么会被拦。

之前写山田那篇文章时，讲过云厂商可以在访问链路上检查域名，给 HTTP 请求返回备案提示页。这次遇到的是 HTTPS：华为自带的浏览器打开网站，直接显示连接失败；换个浏览器，有时又能打开。

网页内容经过加密，连接为什么还会被阻断？既然能拦，为什么连备案提示页都显示不出来？同一个网址，浏览器之间的差别又在哪里？

我最先怀疑浏览器做了特殊处理，一些老手机上也出现了连接失败。为了看清连接日志，我改在同一台电脑上，用 Python 和 curl 做对照。

我的域名已经备案，使用厂商服务还得处理它自己的接入要求。每家各搞一套，很难评价。

这次测试的域名是 `cardchess.brez.top`，上面有已经上线的服务。感兴趣可以用手机自带的浏览器打开，再换 Edge 比较一下。

Python 能访问，curl 却在连接时失败了。

## 连接断在了哪里

我先用 `dig` 查域名。结果里有一条 A 记录，直接指向服务器 IP，没有 CNAME。

`dig` 用来查询 DNS 记录，用法见[《dig 是什么，怎样用它查询 DNS》](/zh/tech/packet-capture/dig-dns-guide/)。接着用 `curl -v` 看连接过程。

第一次输出里先出现了：

```text
HTTP/1.1 200 Connection Established
```

这是环境代理接受 CONNECT 请求、建立隧道时返回的状态。后面的 TLS 握手失败了。

我加上 `--noproxy '*'`，让 curl 直连。日志里能看到 ClientHello 已经发出去，随后出现：

```text
Connection reset by peer
```

TCP 连接已经建立，重置发生在 ClientHello 发出之后。我开始查这条握手消息：里面有哪些内容，会让连接在这个位置被切断？

ClientHello 是 TLS 握手开始时客户端发出的消息。它会告诉对方自己支持哪些协议版本、密码套件和扩展。此时 TCP 连接已经建立，TLS 还在协商，HTTP 请求排在后面。[ClientHello 的结构见 RFC 8446 §4.1.2](https://www.rfc-editor.org/rfc/rfc8446.html#section-4.1.2)。

在这里使用的普通 TLS 1.3 握手中，ClientHello 和服务端的 ServerHello 都以明文发送，ServerHello 之后的握手消息开始加密。[握手流程见 RFC 8446 §1.2](https://www.rfc-editor.org/rfc/rfc8446.html#section-1.2)。字段和消息结构在[《ClientHello：浏览器怎样开始一次 TLS 握手》](/zh/tech/packet-capture/clienthello-guide/)里详细介绍。

我先用 `openssl s_client` 直接连接服务器的 443 端口，分别指定 TLS 1.2 和 TLS 1.3。这两次连接都收到了 RST，也就是 TCP 的连接重置信号。

为了把 TCP 建连和 TLS 握手拆开看，我用 Python 先创建 socket，再给这条连接套上 SSL。

Python 在握手时带上原域名，可以完成 TLS 1.3 握手，返回的证书里也包含这个域名。去掉握手中的这项域名信息，再试一次，也能完成握手。

我在已经建立的 TLS 连接上手动发了一次 HTTP GET，收到了 `HTTP/1.1 302`。另外，用 requests 关闭环境代理、直接连接时，拿到了 HTTP 200。

它们连接的是同一个地址，访问的是同一个域名。我决定比较两个客户端发出的 ClientHello。

## 把三种客户端的 ClientHello 拿出来比较

Python 和 curl 使用的 TLS 库、默认参数不同，生成的 ClientHello 也有差别。

Python 这边，我用 `ssl.MemoryBIO()` 保存 TLS 库生成的握手数据。调用 `do_handshake()` 后，库先输出 ClientHello，再因为等待对端响应抛出 `SSLWantReadError`。这时读取输出缓冲区，就能取到准备发送的字节。

抓 curl 的数据时，我在本地开一个 socket 监听，用 `--connect-to` 把连接目标临时改到本地端口，原来要访问的域名保持在 curl 参数里。这样，本地程序能接到 curl 发出的首批数据。

openssl 命令行客户端也用本地监听接了一份。

拿到数据后，我重新连接真实服务器，把捕获的字节发过去。这样，每次都能发送相同的消息，也能只修改其中一项内容。

重放时，我记录最先出现的结果：连接被 RST 重置，收到首字节为 `0x16` 的 TLS 握手记录，或收到首字节为 `0x15` 的 TLS 告警记录。

| 客户端 | 捕获的握手数据长度 | 重放时的结果 |
|---|---:|---|
| Python / OpenSSL 3.5.5 | 1525 字节 | 收到 TLS 握手记录 |
| openssl CLI / OpenSSL 3.6.0 | 1549 字节 | 收到 TLS 握手记录 |
| curl / LibreSSL-SecureTransport | 328 字节 | RST |

Python 的消息里有 17 个密码套件、11 个扩展；curl 有 49 个密码套件、7 个扩展。curl 还带了 ALPN，声明支持 `h2` 和 `http/1.1`，这项扩展用来协商后面使用的应用协议。

另一个很大的差别在 `key_share`，也就是密钥交换数据。Python 带了 `X25519MLKEM768` 和 `x25519`，其中前一项的密钥交换数据就有 1216 字节。curl 带的是较短的 `x25519`，整份消息也小得多。

差异里既有算法，也有消息长度。我先从域名查起：访问同一个服务器，只修改 ClientHello 中的域名，结果会怎样？

## SNI 的修改

ClientHello 里有一项 SNI，用来告诉对方准备访问哪个域名。一个 IP 上放多个网站时，服务端可以用它选择对应的证书。这里使用的是普通明文 SNI，位于链路上的设备也有机会读到它。[SNI 的定义见 RFC 6066 §3](https://www.rfc-editor.org/rfc/rfc6066.html#section-3)。

我先拿 curl 那份 328 字节的数据，只把 `cardchess.brez.top` 最后的 `p` 改成 `q`。

这样一来，SNI 变成了 `cardchess.brez.toq`。消息长度、密码套件、扩展顺序都保持原样。

使用原域名时，连接被 RST 重置。把最后一个字节改掉，收到的就变成了 TLS 告警。

Python 带着原域名能完成握手，同样的 SNI 在两个客户端上得到了不同结果。我保留原域名，继续比较其他参数。

## 怀疑 TLS 指纹

不同 TLS 库生成的 ClientHello 有各自的特点。前面比较到的套件列表、扩展列表、扩展顺序，都可以被提取出来，组成客户端指纹。

我查了 [JA3](https://github.com/salesforce/ja3) 和 [JA4](https://github.com/FoxIO-LLC/ja4/blob/main/technical_details/JA4.md) 的公开文档，并按它们的规则做了本地计算。Python 和 curl 得到的指纹不同。

这让我想到，检查设备会不会根据某些握手特征选择处理方式。于是我开始改 ClientHello 的内容，把比较从“换一个客户端”缩小到“改一项参数”。

第一项先动 `X25519MLKEM768`。我从 Python 的 `key_share` 中删掉这项数据，其他部分保留。消息从 1525 字节缩到了 305 字节，发送结果也从收到握手记录变成了 RST。

这一步看上去和密钥交换算法有关。我又把 `supported_groups` 中的 `0x11ec` 留着，只从 `key_share` 中删掉相应的密钥数据，结果还是 RST。

我接着逐项删扩展。扩展里既有类型，也有长度和具体内容，外面还套着扩展列表、握手消息和 TLS 记录的长度字段。每删一部分，都要把这些长度重新计算一遍，让消息还能按修改后的结构被解析。

| 对 Python 握手数据做的修改 | 数据长度 | 结果 |
|---|---:|---|
| 原样发送 | 1525 字节 | 收到握手记录 |
| 删除 MLKEM 密钥交换数据，其余保留 | 305 字节 | RST |
| 扩展只保留 SNI、`supported_versions`、`key_share` | 1414 字节 | RST |
| 在上一行基础上加回 `supported_groups` | 1436 字节 | RST |
| 再加回 `ec_point_formats` | 1444 字节 | RST |
| 再加回 `signature_algorithms` | 1472 字节 | 收到握手记录 |
| 原始扩展集合中只删除 `signature_algorithms` | 1502 字节 | RST |

加回 `signature_algorithms` 后，字段内容和消息长度都变了；而这个扩展本身又是 TLS 1.3 证书认证需要的参数，会影响服务端正常处理握手。[协议要求见 RFC 8446 §4.2.3](https://www.rfc-editor.org/rfc/rfc8446.html#section-4.2.3)。

继续删字段，会一直把协议参数和消息大小混在一起。我接下来改用 padding，固定其他字段，单独增加填充字节。

## 用填充字节查消息长度

TLS 有一个编号为 21 的 `padding` 扩展，扩展内容填全零，用来把 ClientHello 调整到指定大小。[RFC 7685](https://www.rfc-editor.org/rfc/rfc7685.html) 定义了它的格式。

我固定了一份已经去掉 MLKEM 密钥数据和 `signature_algorithms` 的消息模板，只调整 padding 中零字节的数量。

消息总长 309 字节时，收到 RST。把它填充到 1494 字节，再发，收到了 TLS 握手记录。

我接着找这份固定模板的长度分界，把消息尺寸按一个字节递增，每个尺寸重复发送三次。扫描结果是：

```text
1438—1448 字节：每个尺寸都是 RST / RST / RST
1449—1453 字节：每个尺寸都收到了三次握手响应
```

我用 MTU 做了一下计算。按照 1500 字节 MTU、20 字节 IPv4 头、20 字节 TCP 基本头，以及 12 字节的 TCP 时间戳相关选项计算，留给 TCP 数据的空间正好是：

```text
1500 − 20 − 20 − 12 = 1448 字节
```

在这组头部和 MTU 条件下，1448 字节可以放进一个 TCP 段，1449 字节就需要跨段传输。这个边界让我开始怀疑，检查逻辑遇到分开到达的握手数据时，处理方式发生了变化。

## 用同一个 OpenSSL，再查一次长短差异

为了再核对一次长短差异，我固定为同一个 OpenSSL 二进制，只调整 `-groups` 参数，先捕获它生成的 ClientHello，再重放到真实服务器。

使用 `X25519MLKEM768:x25519`，生成的消息长 1501 字节，收到了握手记录。

只使用 `x25519`，消息长 315 字节，收到 RST。换成 `secp256r1`，消息长 348 字节，结果也是 RST。

调整 `-groups` 时，算法和消息长度一起变了。接下来，我用完全相同的一份数据，只改变发送方式。

## 同一份 305 字节，分两次写入

我取出之前会收到 RST 的那份 305 字节数据。

先建立连接，一次 `sendall()` 把它发完，结果是 RST。

再建立一条连接，启用 `TCP_NODELAY`，先写入前 100 字节，等 0.15 秒，再写入剩下的 205 字节。这次收到了 TLS 握手记录。

数据的内容、顺序和总量都保持一致。于是我继续换切分位置：前 200 字节加后 105 字节，能收到握手响应；前 300 字节加最后 5 字节，也能收到握手响应。

这次套件、扩展和 SNI 都保持原样，JA3、JA4 的输入也相同，改变的是发送批次和间隔。

程序分批写入 socket，TCP 再把这些数据组织成报文段。线上怎样分段，取决于 TCP 实现和网络条件。[这部分见 RFC 9293 §3.7](https://www.rfc-editor.org/rfc/rfc9293.html#section-3.7)。

我又拿一份 1500 字节的数据试。一次写入可以收到握手响应；改成先写 300 字节、800 字节、1449 字节或 1450 字节，再补上剩余数据，也都收到了握手响应。

最后，我把域名变化和分批发送组合起来，重新对照：

| 数据长度 | 发送方式 | SNI | 结果 |
|---:|---|---|---|
| 305 字节 | 一次写入 | `cardchess.brez.top` | RST |
| 305 字节 | 一次写入 | `cardchess.brez.toq` | TLS alert |
| 305 字节 | 一次写入 | `example.com` | TLS alert |
| 305 字节 | 两次写入 | `cardchess.brez.top` | 收到握手记录 |
| 1448 字节 | 一次写入 | `cardchess.brez.top` | RST |
| 1448 字节 | 一次写入 | `cardchess.brez.toq` | TLS alert |
| 1448 字节 | 两次写入 | `cardchess.brez.top` | 收到握手记录 |

结合这张表和 1448 字节的分界，我的判断是：握手数据分批到达后，检查设备漏掉了对完整 ClientHello 的检查。

按照这个解释，短消息一次到齐，设备读到原域名就重置连接；消息分批到达时，后续检查被漏掉。长消息在上述 MTU 条件下需要跨段传输，短消息分批写入也改变了数据到达的节奏。

## 为什么能阻断，却发不出备案页

这次测试使用普通 SNI，域名已经写在最初的 ClientHello 里，检查设备可以在网站开始传网页之前读到它。

读到域名以后，网络设备可以按照接入规则丢弃数据或重置连接。设备控制了转发路径，就能执行这些操作。

浏览器访问 `https://` 地址时，会先完成 TLS 握手，验证网站身份，再交换 HTTP 请求和响应。

要让浏览器在原域名下正常显示备案页，返回页面的设备需要出示受浏览器信任、与域名匹配的证书。它还要在握手中证明自己能使用对应私钥，然后用协商出的密钥加密 HTTP 响应。[HTTPS 的身份验证见 RFC 9110 §4.3.4](https://www.rfc-editor.org/rfc/rfc9110.html#section-4.3.4)，私钥证明使用的 CertificateVerify 见 [RFC 8446 §4.4.3](https://www.rfc-editor.org/rfc/rfc8446.html#section-4.4.3)。

客户端发出 ClientHello 后，正等着服务端返回 TLS 握手消息。这时直接发来一段 `HTTP/1.1 200 OK` 和备案页 HTML，TLS 解析器会把这段明文当作协议数据读取，随后报错。

发 302 跳转也要先完成同样的握手。302 是 HTTP 响应，浏览器得先在当前 HTTPS 连接里收到它，才能去访问另一个提示地址。

配置了域名证书和私钥的 CDN、WAF，可以先完成客户端这一侧的 TLS 握手，再决定返回网站内容、验证页还是拒绝页。

这次连接在 ClientHello 后就被重置，浏览器还没进入接收 HTTP 响应的阶段。

## 贪得无厌

我的域名已经备案，接入时还得围着厂商自己的要求折腾。每家服务各设一道门槛。在我看来，它就是想让你每个月继续交费。

![排查到最后的心情](images/58f36ef14c3323d5.webp)
