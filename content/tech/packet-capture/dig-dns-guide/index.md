---
title: dig 是什么，怎样用它查询 DNS
date: '2026-10-03T22:46:36+08:00'
draft: false
author: 微风中的快乐
description: 从一条域名查询开始，介绍 dig 的命令写法、DNS 记录、查询状态和 TTL，以及怎样比较递归与权威服务器的回答。
tags:
- DNS
- dig
- 域名
categories:
- 计算机网络
cover:
  image: images/3e7ec9c4654d58db.webp
  relative: true
  hiddenInSingle: true
  alt: dig 是什么，怎样用它查询 DNS
series:
- 网络抓包实战
series_no: 1
---

DNS 的中文名称是域名系统，它保存域名对应的地址等信息。给网站配置域名时，可以把 `example.com` 的 A 记录设为某个 IPv4 地址，访问者就能通过 DNS 查询到这个地址。

`dig` 是查询这些记录的命令行工具。它向 DNS 服务器发送查询，把应答中的状态、记录和响应时间显示出来。它随 BIND 软件提供，名称来自 Domain Information Groper。

查询架构：查哪个名称、查哪种记录、向哪台 DNS 服务器提问。
例如：

```bash
dig @8.8.8.8 example.com A
```

这条命令向 `8.8.8.8` 查询 `example.com` 的 A 记录。A 记录保存 IPv4 地址，`8.8.8.8` 是 Google Public DNS 的服务地址。

![dig 向 DNS 服务器查询 A 记录并接收回答](images/3e7ec9c4654d58db.webp)

## 查询一个域名的地址

在终端执行：

```bash
dig example.com
```

指定域名、略去记录类型时，dig 默认查询 A 记录。略去 `@服务器` 时，它使用自身读取到的 DNS 服务器配置；BIND 的 dig 在常见 Unix 环境下读取 `/etc/resolv.conf`。实际回答查询的服务器地址显示在输出末尾的 `SERVER` 一行。[命令格式与默认行为见 BIND 手册](https://bind9.readthedocs.io/en/stable/manpages.html#dig-dns-lookup-utility)。

同一个名称可以有不同类型的记录。类型写在域名后面：

```bash
dig example.com AAAA
dig example.com MX
dig example.com TXT
```

| 类型 | 保存的内容 | 查询用途 |
|---|---|---|
| A | IPv4 地址 | 查看域名对应的 IPv4 地址 |
| AAAA | IPv6 地址 | 查看域名对应的 IPv6 地址 |
| CNAME | 另一个域名 | 核对别名指向，例如 CDN 提供的接入域名 |
| MX | 邮件服务器及其优先级 | 查看该域名的邮件接收服务器 |
| TXT | 文本 | 核对 SPF、DKIM 和域名验证信息 |
| NS | 名称服务器 | 查看负责相应区域的权威 DNS 服务器 |
| SOA | 区域管理信息 | 查看区域序列号及相关计时参数 |
| CAA | 证书颁发授权信息 | 查看域名允许哪些 CA 签发证书 |

DNS 为不同用途分配了记录类型，其名称和规范出处收录在 [IANA 的 DNS 参数登记表](https://www.iana.org/assignments/dns-parameters/dns-parameters.xhtml#dns-parameters-4)中。

查 DKIM 时，查询名称包含邮件服务配置的选择器。例如：

```bash
dig selector1._domainkey.example.com TXT
```

这里的 `selector1` 是选择器的示例名称，实际名称从邮件服务的 DKIM 配置中取得。

## 读懂查询返回的记录

下面是一段用于说明字段的应答示例，地址采用文档示例地址：

```text
;; ->>HEADER<<- opcode: QUERY, status: NOERROR, id: 12345
;; flags: qr rd ra; QUERY: 1, ANSWER: 1, AUTHORITY: 0, ADDITIONAL: 1

;; OPT PSEUDOSECTION:
; EDNS: version: 0, flags:; udp: 1232

;; QUESTION SECTION:
;example.com.                   IN      A

;; ANSWER SECTION:
example.com.            300     IN      A       192.0.2.80

;; Query time: 8 msec
;; SERVER: 192.0.2.53#53(192.0.2.53) (UDP)
```

`QUESTION SECTION` 列出这次查询的名称和类型；`ANSWER SECTION` 列出返回的答案。

示例中的一条记录可以从左到右读：

```text
example.com.    300    IN    A    192.0.2.80
```

`example.com.` 是记录所属的名称，末尾的点表示完整域名到此结束。`300` 是 TTL，单位为秒。`IN` 表示 Internet 类别，`A` 表示 IPv4 地址记录，`192.0.2.80` 是记录内容。[DNS 应答与记录格式见 RFC 1035](https://www.rfc-editor.org/rfc/rfc1035.html#section-4.1)。

![DNS 记录中的域名、TTL、类别、类型和内容](images/4c3d832e08f30242.webp)

应答中还会用到 `AUTHORITY SECTION` 和 `ADDITIONAL SECTION`。前者可携带指向下一组名称服务器的 NS 记录，或说明区域信息的 SOA 记录；后者可补充名称服务器的 IP 等信息。EDNS 扩展信息显示在 `OPT PSEUDOSECTION` 中。

最后的 `Query time: 8 msec` 表示本次 DNS 查询耗时 8 毫秒。`SERVER` 表示回答查询的 DNS 服务器，示例中的 `#53` 是端口号。

## 查询状态表示什么

输出开头的 `status` 表示服务器如何处理这次查询：

| 状态 | 含义 |
|---|---|
| NOERROR | 应答报告查询处理无错误，具体记录列在答案区 |
| NXDOMAIN | 应答报告查询涉及的名称不存在 |
| SERVFAIL | 服务器未能完成查询，原因包括上游查询失败、DNSSEC 签名验证失败等 |
| REFUSED | 服务器按照访问策略拒绝执行此次查询 |

状态码由 [DNS 协议](https://www.rfc-editor.org/rfc/rfc1035.html#section-4.1.1)定义；Google Public DNS 的[排查文档](https://developers.google.com/speed/public-dns/docs/troubleshooting)也列出了验证失败、委派错误等解析故障。

名称存在、所查类型没有记录时，常见应答是 `NOERROR`，答案区为空，权威区带有 SOA。这种结果称为 NODATA。例如，一个名称配置了 A 记录，查询其尚未配置的 AAAA 记录，就会得到相应的无数据回答。[NODATA 的判读见 RFC 2308 §2.2](https://www.rfc-editor.org/rfc/rfc2308.html#section-2.2)。

如果终端显示 `timed out` 或 `no servers could be reached`，表示本次尝试没有从所查询的服务器收到可用应答，排查对象包括服务器地址、网络连通性和 DNS 服务状态。

## 用短输出查看结果

查看记录内容，可以加 `+short`：

```bash
dig +short example.com A
```

对于前面的 A 记录示例，短输出为：

```text
192.0.2.80
```

查询涉及别名时，短输出也会列出 CNAME 的目标名称。

需要同时保留类型、TTL 和记录内容时，使用：

```bash
dig example.com A +noall +answer
```

其中 `+noall` 关闭各项显示，`+answer` 再打开答案区。这样得到的输出是一行行完整的答案记录。

## 改完解析后，比较谁返回了新记录

DNS 查询经常由递归服务器代为完成。它接到请求后，使用缓存，或继续向其他 DNS 服务器查找答案。权威服务器则保存并回答自己负责区域的记录。[两类服务器的职责见 RFC 9499](https://www.rfc-editor.org/rfc/rfc9499.html#section-6)。

比较默认服务器与 Google Public DNS 的回答，可以依次执行：

```bash
dig example.com A +noall +answer
dig @8.8.8.8 example.com A +noall +answer
```

两次查询使用相同的名称和类型，第二次指定了接收查询的 DNS 服务器。保留 TTL 后，还能看到各份回答中的缓存时间。

TTL 是一条记录可被缓存的时间。权威服务器给出 TTL，递归服务器缓存记录后，通常会在后续回答中显示剩余的缓存时间。例如，一条记录最初的 TTL 为 300 秒，缓存约 60 秒后，回答中的 TTL 会降到约 240 秒。[TTL 的定义见 RFC 1034 §3.6](https://www.rfc-editor.org/rfc/rfc1034.html#section-3.6)。

各处缓存的开始时间分别计算。权威服务器把记录从旧地址改成新地址后，已有缓存会按原先的剩余 TTL 继续计时。修改时将权威记录的 TTL 调低，新数值会随着后续查询进入缓存。

要直接核对权威服务器的配置，先查区域的 NS 记录：

```bash
dig example.com NS +short
```

再把查到的名称服务器填在 `@` 后面。假设其中一台是 `ns1.example.net`：

```bash
dig @ns1.example.net example.com A +norecurse
```

`+norecurse` 表示此次查询关闭递归请求。检查这台服务器对其负责区域给出的记录时，可以同时查看答案和 `aa` 标志；`aa` 表示权威回答。

对于返回同一组固定记录的配置，权威服务器已经给出新地址，而某台递归服务器仍给出旧地址时，就可以继续查看该递归服务器回答里的剩余 TTL。采用地区或线路调度的域名，则会按查询来源等策略返回地址。

## 沿着域名层级查询

`+trace` 让 dig 从根名称服务器开始，沿着委派关系逐级查询：

```bash
dig +trace example.com A
```

以这个域名为例，查询过程会经过：

```text
根名称服务器
    ↓ 返回 .com 的名称服务器信息
.com 名称服务器
    ↓ 返回 example.com 的名称服务器信息
example.com 的权威服务器
    ↓ 返回 A 记录
```

这些查询由运行 dig 的机器逐级发出。每一步都会显示收到的回答及响应服务器，可以据此查看委派指向和后续服务器的应答情况。`+trace` 的具体行为见 [BIND 手册](https://bind9.readthedocs.io/en/stable/manpages.html#dig-dns-lookup-utility)。

## 从 IP 查询反向记录

反向查询使用 `-x`：

```bash
dig -x 8.8.8.8
```

dig 会把 IPv4 地址的四段数字倒序排列，加上 `in-addr.arpa.`，查询相应的 PTR 记录。例如，`8.8.8.8` 对应的查询名称是 `8.8.8.8.in-addr.arpa.`。答案中的 PTR 内容，就是反向 DNS 配置的名称。

## 在终端使用 dig

先查看本机是否已有 dig：

```bash
dig -v
```

Debian、Ubuntu 可以安装提供该命令的 `bind9-dnsutils`：

```bash
sudo apt update
sudo apt install bind9-dnsutils
```

Ubuntu 的[软件包页面](https://packages.ubuntu.com/noble/bind9-dnsutils)列出了这一组 BIND 客户端工具。RHEL 系统使用 `bind-utils`：

```bash
sudo dnf install bind-utils
```

dig 所属的软件包也可见 [Red Hat 的工具说明](https://access.redhat.com/solutions/7131023)。Windows 可以在 WSL 的 Linux 环境中，按所用发行版安装并执行这些命令。
