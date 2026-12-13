---
title: Why HTTPS Connections Get Blocked
date: '2026-11-01T21:34:05+08:00'
draft: false
author: 微风中的快乐
description: A connection reset leads to a closer look at the TLS handshake and why the browser never sees a registration notice.
tags:
- HTTPS
- TLS
- Network Interception
- Website Registration
categories:
- Computer Networks
cover:
  image: images/e3998ce4a526c56b.webp
  relative: true
  hiddenInSingle: false
  alt: Why HTTPS Connections Get Blocked
series:
- Hands-on Packet Analysis
series_no: 3
machineTranslated: true
---

Checked today why HTTPS was blocked.

When writing the article Yamada, it was said that the cloud vendor could check domain name on the access chain and send an HTTP request to return the file. This time, HTTPS: Wa opens the site for a self-portfolio browser, which directly shows that the connection failed; a different browser, sometimes open.

Why are connections blocked when web content is encrypted? If you can stop it, why can't you even show it on the file? Where is the difference between the same web site and the browser?

I'm the first to suspect that browsers have done special work and that some old phones have failed to connect. To see the connection log, I changed it to the same computer, with Python and curl.

My domain name has been filed and the use of the vendor service has to handle its own access requirements. It's hard to do an Assessment for each family.

The test domain name is `cardchess.brez.top`, with a service already online. Interest can be opened with a personal browser on a mobile phone, and then Edge can be compared.

Python is accessible, curl fails when connected.

## Where's the connection broken?

I will first check `dig` with domain name. There was an A in the result, pointing directly to serverIP, no CNAME.

`dig` to query DNS records, see[What's dig? How to query DNS with it?](/en/tech/packet-capture/dig-dns-guide/). Then use `curl -v` to look at the connection.

The first output appeared:

```text
HTTP/1.1 200 Connection Established
```

This is the state that the environmental agent returns when he accepts the CONNECT request and builds the tunnel. TLShandshake failed in the back.

I add an `--noproxy '*'` to make curl straight. The log shows that ClientHello has been sent and then appears:

```text
Connection reset by peer
```

The TCP connection has been established and the replacement occurs after the ClientHello launch. I started looking at this handshake message: What's in it that would cut the connection in this position?

ClientHello is a message from TLS handshake at the beginning of client. It tells the other party which protocol versions, password packages and extensions it supports. The TCP connection has been created, TLS is still in negotiation, and HTTP requests are in the back.[ClientHello is structured as RFC 8446 § 4.1.2](https://www.rfc-editor.org/rfc/rfc8446.html#section-4.1.2).

In normal TLS 1.3 handshake used here, ClientHello and service ServerHello are sent explicitly and handshake message after ServerHello is encrypted.[handshake process see RFC 8446 § 1.2](https://www.rfc-editor.org/rfc/rfc8446.html#section-1.2). Fields and Message Structures[ClientHello: How does the browser start TLS handshake](/en/tech/packet-capture/clienthello-guide/)It's detailed.

I first specify TLS 1.2 and TLS 1.3 with `openssl s_client` directly connected to server. Both connections received a RST, or TCP reset signal.

To open up TCP connection and TLShandshake, I create socket with Python and put SSL on this connection.

Python is here. handshake Take it with you. domain name , can complete TLS 1.3  handshake , returned certificate It's got this in it. domain name . Remove this domain name message from handshake, try again and finish handshake.

I manually started an HTTPGET on an established TLS connection, received `HTTP/1.1 302`. Also, HTTP,200 was obtained when requests was used to shut down the environmental agent and directly connected.

They are connected to the same address and visited by the same domain name. I decided to compare two clients with ClientHello.

## Compare three client ClientHellos

Python and curl differ from TLS library to default argument, and the ClientHello is generated.

Python, this way, I'll use it. `ssl.MemoryBIO()` Saves the TLS library generated handshake Data. After calling `do_handshake()`, the library first exports ClientHello and then waits for the end to throw `SSLWantReadError`. Read the output buffer at this time and get the byte ready to send.

When capturing data from curl, I open an socket local listener, use `--connect-to` to temporarily re-route the connection to the local port, and the domain name that was intended to be accessed remains in the curl parameter. This enables local programs to receive the first data sent out by curl.

openssl command line client also received one with local listening.

When I get the data, I reconnect the real server and send the captured byte over. In this way, the same message can be sent every time and only one of its contents can be modified.

When replayed, I record the first results: the connection is reset by RST, received the first byte for `0x16` TLS  handshake Recording or receipt of the first byte for `0x15` The TLS alarm record.

| client | Length of handshake data captured | Result on Replay |
|---|---:|---|
| Python / OpenSSL 3.5.5 | 1525 byte | Received TLS handshake records |
| openssl CLI / OpenSSL 3.6.0 | 1549 byte | Received TLS handshake records |
| curl / LibreSSL-SecureTransport | 328 byte | RST |

Python messages contained 17 password packages, 11 extensions; curl had 49 password packages, 7 extensions. curl also brought ALPN, declaring support for `h2` and `http/1.1`, an extension used to negotiate application protocols to be used later.

Another big difference is in `key_share`, i. e., key data exchange. Python has `X25519MLKEM768` and `x25519`, of which the previous key exchange data is 1216 byte. curl is a shorter `x25519` and the whole message is much smaller.

The differences are both algorithms and message length. I start with domain name: access to the same server and only modify domain name in ClientHello. What happens?

## Changes to SNI

ClientHello contains an SNI to tell each other which domain name is intended to visit. The server can select an certificate for an IP site when it has more than one site. The normal code SNI is used here, and the device located on the chain is given a chance to read it.[For the definition of SNI see RFC,6066 § 3](https://www.rfc-editor.org/rfc/rfc6066.html#section-3).

I'll take the curl first. 328.  byte ♪ The data, just the data ♪ `cardchess.brez.top` The last. `p` Replace with `q`.

This turned SNI into `cardchess.brez.toq`. Message length, password packages, extension sequences remain as they are.

When using original domain name, the connection was reset by RST. Change the last byte to become an TLS alert.

Python can complete handshake with original domain name, and the same SNI has different results on two client. I keep the original domain name and continue to compare the other parameters.

## Suspect TLS Fingerprints

ClientHello from different TLS libraries has their own characteristics. The previously compared package list, extended list, and extension order can all be extracted and make up an client fingerprint.

I did. [JA3](https://github.com/salesforce/ja3) and [JA4](https://github.com/FoxIO-LLC/ja4/blob/main/technical_details/JA4.md) The public documents and the local calculations are made according to their rules. Python and curl get different fingerprints.

This reminds me that the check device will not select the treatment based on certain handshake features. So I started to change the content of ClientHello by narrowing the comparison from "for one client" to "for one parameter".

First move `X25519MLKEM768`. I deleted this data from Python's `key_share` and kept the rest. Messages were shrunk from 1525 byte to 305 byte, and sent from handshake records received to RST.

This step appears to be related to the key exchange algorithm. I kept the `0x11ec` from `supported_groups` and deleted the corresponding key data from `key_share`. The result was RST.

I went on to delete and expand. The extensions are of both type and length and content, and are accompanied by length fields with extensions, handshake message and TLS records. Each part of the deletion is recalculated so that the message can be sorted according to the modified structure.

| Changes to Pythonhandshake data | Data Length | Result |
|---|---:|---|
| Send as | 1525 byte | Received handshake Record |
| Remove MLKEMkey exchange data, remaining retention | 305 byte | RST |
| Only SNI, `supported_versions`, `key_share` for extensions | 1414 byte | RST |
| Add `supported_groups` from previous line | 1436 byte | RST |
| Add `ec_point_formats` back. | 1444 byte | RST |
| Add `signature_algorithms` back. | 1472 byte | Received handshake Record |
| Remove only `signature_algorithms` from the original extended collection | 1502 byte | RST |

Add `signature_algorithms` After that, the field content and the message length changed; and the extension itself was TLS 1.3.  certificate Parameters required for authentication affect the proper handling of the service handshake .[For protocol requirements see RFC 8446 § 4.2.3](https://www.rfc-editor.org/rfc/rfc8446.html#section-4.2.3).

Continuing to delete fields will mix protocol parameters with message size. I will then use padding to fix the other fields and add byte separately.

## Use byte to check message length

TLS has an `padding` extension with a 21 number, the extension is completely empty and is used to resize the ClientHello to the specified size.[RFC 7685](https://www.rfc-editor.org/rfc/rfc7685.html) Defines its format.

I fixed a message MLKEMkey and `signature_algorithms` template that had been removed and only zero byte in padding.

The headline 309.  byte RST. Fill it in to 1494 byte, re-release, TLS handshake records received.

I went on to look for this fixed template length split, and I increased the message size by an byte and sent it three times per dimension. The results of the scan were:

```text
1438—1448 字节：每个尺寸都是 RST / RST / RST
1449—1453 字节：每个尺寸都收到了三次握手响应
```

I made a calculation with MTU. The space reserved for TCP data is based on the byte MTU, 20 byte IPv4 head, 20 byte TCP basic head, and 12 byte TCP time stamp related options:

```text
1500 − 20 − 20 − 12 = 1448 字节
```

Under this group head and MTU, 1448 byte can be placed in an TCP segment and 1449 byte requires cross-section transmission. This boundary has led me to wonder how the logic of checking has changed when handshake data is encountered separately.

## Use the same OpenSSL, check the length difference again.

To check the length difference again, I fixed it to the same OpenSSL binary, adjusting only the `-groups` parameter, first captures the ClientHello it generates and then returns it to the real server.

Using `X25519MLKEM768:x25519`, the message was generated for a length of 1501 byte, and handshake records were received.

Only `x25519`, long 315 byte, RST. Replace `secp256r1`, header 348 byte, and result is also RST.

When you adjust `-groups`, the algorithm changes with the length of the message. Next, I'll use exactly the same data, just to change the way it is sent.

## Same 305byte, written twice

I'll get the 305 byte data before I remove RST.

Set up the connection first and send it out once `sendall()` turns RST.

Create another connection. Enable `TCP_NODELAY`, write first 100  byte Wait for 0.15 seconds and write the remaining 205.  byte . This time TLShandshake records were received.

The content, sequence and aggregates of the data are consistent. So I went on to switch points: 200 in front.  byte Add 105  byte Copy that. handshake Response;up 300  byte Add the last five.  byte And you can get it. handshake Response.

This package, extension and SNI are all as they are, and the JA3 and JA4 inputs are the same, changing the batch and interval.

The program batches into socket, TCP and organises the data into message. How the lines are broken depends on the TCP implementation and network conditions.[See RFC 9293 § 3.7 for this part.](https://www.rfc-editor.org/rfc/rfc9293.html#section-3.7).

I'm taking another 1500 byte data test. An handshake response can be received at one time; instead of writing 300 byte, 800 byte, 1449 byte or 1450 byte and then adding the remaining data, an handshake response has been received.

Finally, I combine the domain name changes and batches and re-reference them to:

| Data Length | Send By | SNI | Result |
|---:|---|---|---|
| 305 byte | Write once | `cardchess.brez.top` | RST |
| 305 byte | Write once | `cardchess.brez.toq` | TLS alert |
| 305 byte | Write once | `example.com` | TLS alert |
| 305 byte | Write twice | `cardchess.brez.top` | Received handshake Record |
| 1448 byte | Write once | `cardchess.brez.top` | RST |
| 1448 byte | Write once | `cardchess.brez.toq` | TLS alert |
| 1448 byte | Write twice | `cardchess.brez.top` | Received handshake Record |

In conjunction with this table and the 1448 byte divide, my judgement is that when the handshake data batch arrives, the inspection device missing the full ClientHello check.

According to this explanation, when the text came in, the device read the original domain name and the connection was reset; when the message arrived in batches, the follow-up check was missed. Long messages need to be transmitted across segments under the above-mentioned MTU conditions, and SMS batches change the rhythm of data arrival.

## Why can't you stop it? You can't send a copy.

This test was conducted using regular SNI. domain name It was written in the original ClintHello, and the check device can be read before the web page begins to be uploaded.

After reading domain name, the network device can discard data or reset connections in accordance with access rules. The equipment controls the transmission path and allows these operations to be performed.

When the browser accesss the `https://` address, TLS handshake is completed, site identity is verified and HTTP requests and responses are exchanged.

To get the browser in place. domain name Shows the file page in its normal display, and the device that returns the page needs to show the browser's trust, and domain name  matching  certificate . It also proves in handshake that it can use the corresponding private key and then uses the negotiated key encryption HTTP response.[See RFC 9110 § 4.3.4 for HTTPS authentication](https://www.rfc-editor.org/rfc/rfc9110.html#section-4.3.4), private key for CertificateVerify see [RFC 8446 §4.4.3](https://www.rfc-editor.org/rfc/rfc8446.html#section-4.4.3).

After client has sent ClientHello, waiting for the server to return TLS handshake message. A paragraph `HTTP/1.1 200 OK` and a filing page HTML, which is read as protocol data by the TLS Solver, is sent directly at this time and is subsequently misreported.

The same handshake must be completed for the 302 jump first. 302 is an HTTP response, and the browser must receive it in the current HTTPS connection before it can access another hint address.

Configures CDN, WAF for domain name certificate and private key to complete client TLS handshake on this side and decides whether to return the content of the website, verify the page or reject it.

The connection was reset after ClientHello and the browser is not yet in the receiving stage of the HTTP response.

## I'm so greedy.

My domain name has been filed and access has to be surrounded by the manufacturer's own demands. Each service has a threshold. In my opinion, it just wants you to keep paying every month.

![I've got the last feeling in the platoon.](images/58f36ef14c3323d5.webp)
