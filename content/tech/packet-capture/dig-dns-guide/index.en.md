---
title: How to Query DNS with dig
date: '2026-10-03T22:46:36+08:00'
draft: false
author: 微风中的快乐
description: Read DNS records, status codes and TTLs, then compare recursive and authoritative answers.
tags:
- DNS
- dig
- Domain Names
categories:
- Computer Networks
cover:
  image: images/3e7ec9c4654d58db.webp
  relative: true
  hiddenInSingle: true
  alt: How to Query DNS with dig
series:
- Hands-on Packet Analysis
series_no: 1
machineTranslated: true
---

The Chinese name of DNS is the domain name system, which saves information such as an address for domain name. Configure domain name for the website, you can set an `example.com` A record to an IPv4 address, which visitors can access through DNS.

`dig` is the command line tool for querying these records. It sends a query to DNSserver to display the status, record and response time of the answer. It is supplied with BIND software with a name from Domain Information Groper.

Query structure: find out which name, which records, which DNSserver to ask.
For example:

```bash
dig @8.8.8.8 example.com A
```

This command queryes `8.8.8.8` for `example.com` records A. A Recording IPv4 address, `8.8.8.8` is the service address for Google Public DNS.

![dig Query to DNSserver Record A and receive answer](images/3e7ec9c4654d58db.webp)

## Query an domain name address

Execution at terminal:

```bash
dig example.com
```

dig Default query A record when specifying domain name, omitting the record type. When omitting `@server`, it uses its own read DNSserver configuration; dig of BIND reads `/etc/resolv.conf` in a common Unix environment. The server address that actually answers the query is displayed in the `SERVER` line at the end of the output.[Command format and default behaviour see BIND manual](https://bind9.readthedocs.io/en/stable/manpages.html#dig-dns-lookup-utility).

The same name may have different types of records. Type written after domain name:

```bash
dig example.com AAAA
dig example.com MX
dig example.com TXT
```

| Type | Saved Contents | Query Purpose |
|---|---|---|
| A | IPv4 Address | View domain name corresponding IPv4 addresses |
| AAAA | IPv6 Address | View domain name corresponding IPv6 addresses |
| CNAME | Another domain name | Check aliases, e.g. access from CDN domain name |
| MX | Mail server and its priority | View the domain name's mail receipt server |
| TXT | Text | Verify SPF, DKIM and domain name authentication information |
| NS | Name server | View authority for the respective area DNS server |
| SOA | Regional management information | View area serial numbers and associated time parameters |
| CAA | certificate Issuance authorization information | View domain name which CA is allowed to issue certificate |

DNS Record type assigned for different uses with name and specification included in [DNS Parameter Registration Table for IANA](https://www.iana.org/assignments/dns-parameters/dns-parameters.xhtml#dns-parameters-4)Yeah.

When checking DKIM, the query name contains the selection of the mail service configuration. For example:

```bash
dig selector1._domainkey.example.com TXT
```

Here `selector1` is the example name of the selector, which is obtained from the mail service 's DKIM configuration.

## Reads the records of the query return

The following is an example of an answer to an illustration field using a document example address:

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

`QUESTION SECTION` lists the name and type of this query; `ANSWER SECTION` lists the answers returned.

A record in the example can be read from left to right:

```text
example.com.    300    IN    A    192.0.2.80
```

`example.com.` is the name to which the record belongs, and the point at the end indicates the complete domain name at this end. `300` is TTL, in seconds. `IN` means Internet category, `A` means IPv4 address record, and `192.0.2.80` is the record content.[DNS Answers and records format see RFC 1035](https://www.rfc-editor.org/rfc/rfc1035.html#section-4.1).

![DNS records domain name, TTL, categories, types and contents](images/4c3d832e08f30242.webp)

`AUTHORITY SECTION` and `ADDITIONAL SECTION` will be used in the answer. The former may carry an NS record pointing to the next group of names server, or an SOA record describing regional information; the latter may supplement information such as IP for the name server. EDNS extension information is displayed in `OPT PSEUDOSECTION`.

The last `Query time: 8 msec` indicates that this DNS query takes 8 milliseconds. `SERVER` means DNS server that answers the query, and `#53` in the example is the port number.

## What does the query state mean?

Output `status` at the beginning means server how to handle this query:

| Status | Meaning |
|---|---|
| NOERROR | No error in the response report query processing, specifically recorded in the answer area |
| NXDOMAIN | The name of the response report query does not exist |
| SERVFAIL | server Query could not be completed for reasons such as failure of upstream query, failure of DNSSEC signature authentication, etc. |
| REFUSED | server refuses to execute this query according to access policy |

The [DNS specification](https://www.rfc-editor.org/rfc/rfc1035.html#section-4.1.1) defines the status codes. See also the [Google Public DNS troubleshooting guide](https://developers.google.com/speed/public-dns/docs/troubleshooting).

When the name exists and the type examined is not recorded, the common answer is `NOERROR`, the answer area is empty and the authority area is SOA. This result is called NODATA. For example, if a name is configured to record A, query the AAAA record, which is not configured, the corresponding undata answer will be given.[See RFC 2308 § 2.2 for NODATA interpretation](https://www.rfc-editor.org/rfc/rfc2308.html#section-2.2).

If the terminal displays `timed out` or `no servers could be reached`, it means that no answer has been received from the server query. The list includes server addresses, network connectivity and DNS service status.

## View results with short output

View record contents to add `+short`:

```bash
dig +short example.com A
```

For example of record A in front, short output is:

```text
192.0.2.80
```

The short output also lists the target name for CNAME when the query involves aliases.

Use if both type, TTL and record content are required:

```bash
dig example.com A +noall +answer
```

Of which `+noall` closes the displays, `+answer` opens the answer area again. The output thus obtained is a complete record of the answer in a row.

## After reprogramming, compare who returned the new records

The DNS query is often completed by the Recursive server proxy. It uses a cache when requested, or continues to find answers with other DNSserver. The authority server keeps and answers its own records of the area.[Two types of server function see RFC 9499](https://www.rfc-editor.org/rfc/rfc9499.html#section-6).

Compare the default server answer to Google Public DNS and you can execute it sequentially:

```bash
dig example.com A +noall +answer
dig @8.8.8.8 example.com A +noall +answer
```

The same name and type are used for two queries, and the second DNSserver for receiving queries is specified. After retaining TTL, you can also see the cache time in each reply.

TTL is the time when the record can be cached. The authority server gives TTL and returns to the server cache record and usually shows the remaining cache time in the follow-up reply. For example, one record of an initial TTL is 300 seconds, and the cache is about 60 seconds later, and the answer TTL drops to about 240 seconds.[TTL is defined in RFC 1034 § 3.6](https://www.rfc-editor.org/rfc/rfc1034.html#section-3.6).

The start time of each cache is calculated separately. The authority server changes the record from the old address to the new address, and the cache is available to continue with the original remaining TTL. Lowers the authoritative TTL when modified, and the new values enter the cache as a follow-up query.

To directly check the configuration of authority server, check the area NS records:

```bash
dig example.com NS +short
```

Fill in the name server found behind `@`. Suppose one of them is `ns1.example.net`:

```bash
dig @ns1.example.net example.com A +norecurse
```

`+norecurse` indicates the request to close the query in return. When checking the records given by this server to its area of responsibility, you can also view the answer and the `aa` sign; `aa` is an authoritative answer.

The authority server has given a new address for returning the same set of fixed records, and the remaining TTL from the server reply can be continued when a return server gives the old address. domain name using area or line schedule is returned to the address using a search source strategy.

## Query along domain name

`+trace` let dig start with the root name server and follow the assignment line in a step by step:

```bash
dig +trace example.com A
```

In the case of this domain name, the query will pass through:

```text
根名称服务器
    ↓ 返回 .com 的名称服务器信息
.com 名称服务器
    ↓ 返回 example.com 的名称服务器信息
example.com 的权威服务器
    ↓ 返回 A 记录
```

These queries are sent by the machine running dig. Each step shows the responses received and the response to server, which allows you to view the response to the assignment point and follow-up to server. See `+trace` for specific acts [BIND Handbook](https://bind9.readthedocs.io/en/stable/manpages.html#dig-dns-lookup-utility).

## Reverse Record from IP Query

Reverse query with `-x`:

```bash
dig -x 8.8.8.8
```

dig sets four paragraphs of the IPv4 address in reverse, plus `in-addr.arpa.`, and asks for the corresponding PTR record. For example, `8.8.8.8` corresponds to the query name `8.8.8.8.in-addr.arpa.`. The PTR content of the answer is the name of the reverse DNS configuration.

## Use dig in terminal

Check if there is an dig:

```bash
dig -v
```

Debian, Ubuntu can install `bind9-dnsutils` that provides the command:

```bash
sudo apt update
sudo apt install bind9-dnsutils
```

Ubuntu[Package Page](https://packages.ubuntu.com/noble/bind9-dnsutils)Lists this group of BINDclient tools. RHEL system `bind-utils`:

```bash
sudo dnf install bind-utils
```

The dig belonging package is also visible [Tool Notes for Red Hat](https://access.redhat.com/solutions/7131023). Windows can install and execute these commands in an Linux environment of WSL.
