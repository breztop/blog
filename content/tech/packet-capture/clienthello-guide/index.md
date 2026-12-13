---
title: ClientHello：浏览器怎样开始一次 TLS 握手
date: '2026-10-25T21:21:25+08:00'
draft: false
author: 微风中的快乐
description: 从一张协商单讲起，介绍 ClientHello 在 TLS 握手中的用途，逐项拆解记录头、六个正文字段、常用扩展和一份实际生成的字节示例。
tags:
- TLS
- ClientHello
- Wireshark
- HTTPS
categories:
- 计算机网络
cover:
  image: images/9e33115d53298dfd.webp
  relative: true
  hiddenInSingle: true
  alt: ClientHello：浏览器怎样开始一次 TLS 握手
series:
- 网络抓包实战
series_no: 2
---

小明想和图书馆管理员用暗号传递借书信息。开始之前，两个人要先选一种都会使用的方法。

小明递过去一张纸，上面写着：我要找哪个窗口、我会哪些方法，以及准备拿来协商的公开材料。管理员看完，选出双方都支持的方法。小明再核对管理员的身份，双方完成后续协商，开始传递消息。

浏览器访问 HTTPS 网站时，也会先发送这样一张“协商单”，它的名字叫 **ClientHello**。Client 是客户端，Hello 是问候，合起来就是客户端发出的开场消息。

![客户端先向服务器递出一张协商单](images/9e33115d53298dfd.webp)

## 浏览器为什么先发这条消息

浏览器和网站服务器各自支持一些通信规则。它们需要选定协议版本、保护数据的方法，以及建立密钥所用的参数，才能继续交换受保护的数据。

负责这项工作的协议叫 TLS，英文全称是 Transport Layer Security，中文通常称为传输层安全协议。双方交换参数、核对身份并建立密钥的过程，叫 TLS 握手。

以一条基于 TCP 的 HTTPS 连接为例，浏览器先查到服务器地址，建立 TCP 连接，再开始 TLS 握手。ClientHello 是客户端在这次握手中首先发送的消息。

它会列出客户端准备采用的参数，并通过扩展携带访问的域名、应用协议选项、公开密钥份额等信息。服务器读取这些内容，决定使用哪一组参数继续通信。

例如，浏览器准备访问：

```text
https://example.com/books
```

普通 SNI 扩展里可以写着 `example.com`；稍后发出的 HTTP 请求再携带 `/books` 这个路径。

## ClientHello 发出以后，双方继续做什么

下面是一条 TLS 1.3 首次连接、使用服务器证书认证的握手流程。

客户端发送 ClientHello，服务器从提供的选项中选择版本、密码套件和密钥交换参数，通过 ServerHello 回答。

双方利用密钥交换数据建立握手阶段的密钥。接下来，服务器发送加密的扩展参数、证书、私钥签名证明和 Finished 消息。客户端验证这些内容，再发送自己的 Finished，完成握手。HTTP 请求和响应随后使用应用阶段的密钥传输。

![TLS 1.3 中明文消息、加密握手与 HTTP 数据的先后关系](images/5e8a7cc8c93d99f9.webp)

在这条流程里，**ClientHello 和 ServerHello 都以明文传输**。ServerHello 后面的握手消息进入加密保护，包括服务器证书。这个加密起点见 [RFC 8446 §1.2](https://www.rfc-editor.org/rfc/rfc8446.html#section-1.2)。

其中，Certificate 消息携带证书；CertificateVerify 携带服务器对握手记录的签名，用来证明它能使用证书对应的私钥；Finished 用来校验本次握手记录。浏览器完成证书和握手验证后，接受这条连接上的网站身份。

## 从外面看，它有三层

ClientHello 正文加上握手消息头，组成一条 ClientHello 握手消息，再由 TLS 记录承载。下面先看一份本地生成的例子。

这份例子由 Python 调用 OpenSSL 3.0.13 生成，设置了域名 `example.com`，提供 TLS 1.3、TLS 1.2，以及 `h2`、`http/1.1` 两个应用协议选项。

捕获到的完整 TLS 记录长 517 字节，开头是：

```text
16 03 01 02 00    01 00 01 fc    ...
└─ TLS 记录头 ─┘ └─ 握手消息头 ─┘
     5 字节           4 字节
```

这里每两个十六进制数字表示一个字节，一个字节有 8 位。下文用 `0x` 标明十六进制，例如 `0x16` 的十进制值是 22。

前 5 字节是 TLS 记录头：

| 字节 | 内容 | 在这个例子中的含义 |
|---|---|---|
| `16` | 记录类型 | `0x16` 表示握手记录 |
| `03 01` | 兼容版本字段 | 初次 ClientHello 记录使用的历史版本编码 |
| `02 00` | 后续记录内容的长度 | `0x0200`，也就是 512 字节 |

接下来的 4 字节属于握手消息头：

| 字节 | 内容 | 在这个例子中的含义 |
|---|---|---|
| `01` | 握手消息类型 | `0x01` 表示 ClientHello |
| `00 01 fc` | ClientHello 正文长度 | `0x0001fc`，也就是 508 字节 |

于是，这份记录的长度关系就是：

```text
5 字节记录头 + 4 字节握手头 + 508 字节正文 = 517 字节
```

![TLS 记录、握手消息和 ClientHello 正文的嵌套结构](images/96b5bb85a829b5f8.webp)

TLS 记录还会交给 TCP 传输。TCP 根据发送和网络条件组织报文段，一条握手消息可以跨多个报文段到达；较大的握手消息也可以由多条 TLS 记录承载。接收端按各层长度还原消息，再解析字段。[TCP 分段与应用数据的关系见 RFC 9293 §3.7](https://www.rfc-editor.org/rfc/rfc9293.html#section-3.7)。

## ClientHello 正文的六个字段

正文从 `legacy_version` 开始，按下面的顺序排列。长度可变的字段，会先写内容的字节数，再写具体内容。

| 字段 | 编码方式 | 主要用途 |
|---|---|---|
| `legacy_version` | 2 字节 | 保留兼容旧实现的版本编码 |
| `random` | 32 字节 | 携带本次握手的客户端随机数 |
| `legacy_session_id` | 1 字节长度，加 0—32 字节内容 | 保留兼容用途的会话标识 |
| `cipher_suites` | 2 字节长度，加一组 2 字节编号 | 提供密码套件列表 |
| `legacy_compression_methods` | TLS 1.3 中为 `01 00` | 保留压缩方法字段，填写空压缩方法 |
| `extensions` | 2 字节总长度，加多个扩展 | 携带域名、版本、密钥交换等参数 |

字段定义见 [RFC 8446 §4.1.2](https://www.rfc-editor.org/rfc/rfc8446.html#section-4.1.2)，OpenSSL 也提供了[逐项读取 ClientHello 字段的接口](https://docs.openssl.org/master/man3/SSL_CTX_set_client_hello_cb/)。

### legacy_version：保留在原位置的版本字段

TLS 1.3 的这个字段填写 `03 03`，也就是历史上的 TLS 1.2 编码。`legacy` 的意思是历史保留，这个位置继续沿用旧格式，方便已有实现处理。

客户端实际支持的版本写在 `supported_versions` 扩展中。TLS 1.3 的编码是 `03 04`。

因此，读这一份 TLS 1.3 ClientHello 时，会依次看到记录头里的 `03 01`、正文中的 `03 03`，以及扩展列表中的 `03 04`。前两处承担兼容用途，版本协商使用扩展里给出的列表。

### random：本次握手的随机数

客户端使用密码学随机数发生器生成 32 字节，放在 `random` 中。服务器也会在 ServerHello 中提供自己的随机数。

这些值随消息一起进入握手记录，参与后面的摘要与校验。每次生成的新值，使不同握手具有各自的随机输入。

### legacy_session_id：兼容用途的会话标识

这个字段先用 1 字节说明内容长度。长度为零时，字段里就保留这个长度字节；内容为 32 字节时，编码后的字段总共占 33 字节。

TLS 1.3 的兼容模式会使用一个非空会话标识，服务器在 ServerHello 中回显它。本地例子里，这一项正好占 33 字节。

### cipher_suites：列出保护数据的方法

密码套件用 2 字节编号表示。TLS 1.3 中，套件确定保护记录所用的对称加密算法，以及用于密钥派生和握手摘要的哈希算法。

例如：

```text
13 01 → TLS_AES_128_GCM_SHA256
13 02 → TLS_AES_256_GCM_SHA384
13 03 → TLS_CHACHA20_POLY1305_SHA256
```

以第一项为例，AES-128-GCM 用于加密和认证记录，SHA-256 用于相应的密钥派生与握手摘要计算。服务器从客户端提供的套件中选择一项，通过 ServerHello 返回。编号和套件定义收录在 [IANA 的 TLS 参数登记表](https://www.iana.org/assignments/tls-parameters/tls-parameters.xhtml#tls-parameters-4)中。

### legacy_compression_methods：填写空压缩方法

TLS 1.3 中，这个字段的编码是：

```text
01 00
```

`01` 表示后面有 1 字节内容，`00` 表示空压缩方法。它沿用原有消息格式。

### extensions：把具体功能分别放进去

正文里的许多功能集中在扩展列表。每个扩展有自己的类型编号、内容长度和内容。

```text
扩展类型：2 字节
内容长度：2 字节
扩展内容：按照前面的长度读取
```

接收方先读扩展编号，判断这是哪项功能，再按长度取出对应数据。扩展列表前面还有一个 2 字节的总长度，用来说明这一整组扩展占多少字节。

## 常用扩展具体在做什么

![SNI、版本、交换组、公开份额、签名算法与 ALPN 的用途](images/3cd611c86548a522.webp)

| 扩展 | 十进制编号 | 携带的信息 |
|---|---:|---|
| `server_name`，通常称为 SNI | 0 | 准备访问的服务器名称 |
| `supported_groups` | 10 | 支持哪些密钥交换组 |
| `signature_algorithms` | 13 | 支持哪些签名算法 |
| `application_layer_protocol_negotiation`，简称 ALPN | 16 | 提供哪些应用协议选项 |
| `supported_versions` | 43 | 支持哪些 TLS 版本 |
| `key_share` | 51 | 已准备好的公开密钥交换数据 |

扩展编号可在 [IANA 的 TLS 扩展登记表](https://www.iana.org/assignments/tls-extensiontype-values/tls-extensiontype-values.xhtml)中查询。

### SNI：告诉服务器要访问哪个域名

同一个 IP 可以承载多个网站。客户端先连到这个 IP，再通过 SNI 写明自己准备访问的名称，例如 `example.com`。

服务端可以据此选取网站配置和相应证书。普通 ClientHello 中的 SNI 以明文出现，经过这条路径的设备也能读取其中的名称。[SNI 的用途和结构见 RFC 6066 §3](https://www.rfc-editor.org/rfc/rfc6066.html#section-3)。

### supported_versions：列出实际准备协商的版本

本地例子的扩展内容是：

```text
04 03 04 03 03
```

第一个 `04` 表示版本列表占 4 字节。后面每 2 字节是一项版本：`03 04` 表示 TLS 1.3，`03 03` 表示 TLS 1.2。

服务器选定 TLS 1.3 后，在 ServerHello 的同名扩展中返回 `03 04`。

### supported_groups 和 key_share：先列选项，再带上协商材料

`supported_groups` 列出客户端支持的密钥交换组，例如 X25519、secp256r1。组规定了密钥交换采用的数学参数和运算方法。

`key_share` 携带已经准备好的公开份额。每一份包含组编号、数据长度和公开数据。本地例子使用 X25519，公开数据长 32 字节。

以 X25519 交换为例，客户端在本地生成临时私钥，把对应公开份额放进 ClientHello。服务器生成自己的临时私钥和公开份额，把公开份额放进 ServerHello。

客户端结合自己的私钥与服务器公开份额计算协商秘密，服务器结合自己的私钥与客户端公开份额完成对应计算，双方得到相同的秘密值。随后，TLS 使用密钥派生函数和握手记录，生成不同方向、不同阶段所用的通信密钥。

### signature_algorithms：说明支持哪些身份签名

客户端在这里列出签名算法，例如 ECDSA、RSA-PSS 对应的签名方案。

服务器在证书认证过程中选择双方支持的方案，用证书对应的私钥对握手记录签名。客户端用证书中的公钥验证签名，核对服务端对私钥的使用能力。

密钥交换组负责协商秘密，密码套件负责数据保护和相应哈希，签名方案负责身份认证中的签名。它们分别放在对应的字段或扩展中。

### ALPN：决定稍后使用哪种应用协议

客户端可以在 ALPN 中列出 `h2` 和 `http/1.1`，分别表示 HTTP/2 和 HTTP/1.1。

服务器从中选定一个。在 TLS 1.3 握手里，服务端的 ALPN 选择通过加密的 EncryptedExtensions 返回。握手完成后，双方按选定协议交换 HTTP 数据。[ALPN 的基本定义见 RFC 7301](https://www.rfc-editor.org/rfc/rfc7301.html)，在 TLS 1.3 中的消息位置见 [RFC 8446 §4.2](https://www.rfc-editor.org/rfc/rfc8446.html#section-4.2)。

## 把一段 SNI 数据逐字节拆开

本地例子的 SNI 扩展总共 20 字节：

```text
00 00  00 10  00 0e  00  00 0b  65 78 61 6d 70 6c 65 2e 63 6f 6d
```

按顺序读：

| 字节 | 含义 |
|---|---|
| `00 00` | 扩展类型 0，即 `server_name` |
| `00 10` | 扩展内容长 16 字节 |
| `00 0e` | 内部名称列表长 14 字节 |
| `00` | 名称类型为 `host_name` |
| `00 0b` | 名称长 11 字节 |
| 后面的 11 字节 | 字符 `example.com` 的编码 |

名称长 11 字节，加上 1 字节名称类型和 2 字节名称长度，组成 14 字节的列表；再加列表自己的 2 字节长度，成为 16 字节的扩展内容；最外面还有扩展类型和扩展长度，共占 4 字节。

本地捕获的 ClientHello 正文也可以按同样的方法相加：

```text
legacy_version                 2
random                        32
legacy_session_id             33
cipher_suites                 64
legacy_compression_methods     2
extensions                   375
────────────────────────────────
正文合计                     508 字节
```

其中，密码套件字段包含 2 字节长度和 62 字节编号列表；扩展字段包含 2 字节总长度和 373 字节扩展数据。这个例子有 12 项扩展，其中 padding 的内容占 182 字节。

padding 用零字节填充消息，把 ClientHello 调整到需要的尺寸，其定义见 [RFC 7685](https://www.rfc-editor.org/rfc/rfc7685.html)。扩展类型和内容数量变化时，ClientHello 的长度也随之变化。

## 服务器要求补充参数时，会再发一次 ClientHello

客户端有时会列出支持某个交换组，却先提供另一个组的公开份额。服务器选择前者时，可以通过 HelloRetryRequest 指定所需的交换组。

客户端收到后，准备相应的公开份额，更新 `key_share`，发送第二个 ClientHello。服务端还可在 `cookie` 扩展中附带数据，客户端在第二个 ClientHello 中回传该数据。

会话恢复也会使用 ClientHello。TLS 1.3 通过 `pre_shared_key` 等扩展携带恢复会话所需的标识和验证数据，这个扩展放在扩展列表的最后。

## ECH 怎样保护 ClientHello 里的名称

客户端和服务端启用 ECH，也就是 Encrypted ClientHello 时，客户端会构造内外两份 ClientHello。

内层称为 ClientHelloInner，包含需要保护的真实服务器名称等参数。外层称为 ClientHelloOuter，携带面向接入节点的公开信息，以及装有内层加密内容的 ECH 扩展。

接收节点使用相应密钥解开内层消息，再继续处理握手。路径上的观察者看到外层消息和连接目的 IP，内层名称则受到加密保护。[ECH 的结构见 RFC 9849 §3.2](https://www.rfc-editor.org/rfc/rfc9849.html#section-3.2)。

## 在抓包里查看 ClientHello

在 Wireshark 中打开抓包文件，输入显示过滤器：

```text
tls.handshake.type == 1
```

选择匹配结果，展开 TLS 协议树里的 `Handshake Protocol: Client Hello`，就能查看随机数、套件列表和扩展。SNI、ALPN、版本列表和 `key_share` 各有自己的节点。字段名称见 [Wireshark 的 TLS 显示过滤器文档](https://www.wireshark.org/docs/dfref/t/tls.html)。
