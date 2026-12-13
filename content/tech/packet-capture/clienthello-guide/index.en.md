---
title: 'ClientHello: How a Browser Starts a TLS Handshake'
date: '2026-10-25T21:21:25+08:00'
draft: false
author: 微风中的快乐
description: Read a TLS ClientHello byte by byte, from the record header through the six main fields and common extensions.
tags:
- TLS
- ClientHello
- Wireshark
- HTTPS
categories:
- Computer Networks
cover:
  image: images/9e33115d53298dfd.webp
  relative: true
  hiddenInSingle: true
  alt: 'ClientHello: How a Browser Starts a TLS Handshake'
series:
- Hands-on Packet Analysis
series_no: 2
machineTranslated: true
---

Ming and the librarians used code signals to transmit lending information. Before we start, two people have to choose a method that they all use.

Ming handed over a piece of paper that said: "What window am I looking for, what way I'm going to get, and what public materials I'm gonna get for the consultation." The manager completed the reading and selected a method that was supported by both parties. Siao Ming will check the identity of the manager and the parties will complete the follow-up consultations and begin to transmit the message.

When browser accesses the HTTPS site, it also sends a "consultation list" called **ClientHello**. Client is client, Hello is a greeting, and together it is an opening message from client.

![client first hand out a negotiation sheet to server](images/9e33115d53298dfd.webp)

## Why did the browser send this message first?

Browsers and websites server support some of the rules of communication. They need to select the protocol version, the method of data protection, and the parameters used to create key in order to continue the exchange of protected data.

The agreement for this task is called TLS, fully known in English as Transport Layer Security, and in Chinese is commonly known as the transport layer security protocol. The process of exchanging parameters, checking identities and creating key is called TLShandshake.

Take an example of an HTTPS connection based on TCP, the browser first finds an server address, creates an TCP connection, and then starts an TLShandshake. ClientHello is the first message sent by client in this handshake.

It lists the parameters to be used by client and extends the information on carrying access to domain name, application protocol options, public key shares, etc. server Reads the contents and determines which set of parameters to continue the communication.

For example, browsers are ready to visit:

```text
https://example.com/books
```

Normal SNI extension can write `example.com`; a later HTTP request to carry the `/books` path.

## What do the parties continue to do after ClientHello?

The following is an TLS 1.3 handshake process that was first connected and authenticated with servercertificate.

client Sends ClientHello and server selects versions, password packages and key swap parameters from the options provided. Answers by ServerHello.

Both parties use key to exchange data to create handshake stage key. Next, server sends encrypted extension parameters, certificate, private key signature certificates and Finished messages. client validates these contents and sends its own Finished, completing handshake. HTTP Request and respond to the key transfer during the subsequent application phase.

![TLS 1.3 Sequence of handshake with HTTP data](images/5e8a7cc8c93d99f9.webp)

In this process, **ClientHello and ServerHello are transmitted by explicit**. handshake message after ServerHello, enter encryption protection, including servercertificate. See this encryption starting point. [RFC 8446 §1.2](https://www.rfc-editor.org/rfc/rfc8446.html#section-1.2).

Of these, Certificate messages carry certificate; CertificateVerify carries the signature of server vs. handshake records to prove that it can use the certificate corresponding private key; Finished is used to verify this handshake record. The browser accepts the site identity on this connection after certificate and handshake are authenticated.

## From outside, it's three floors.

ClientHello text with handshake message header, form an ClientHellohandshake message and be carried by an TLS record. Here's an example of local production.

This example was created by Python calling OpenSSL. domain name  `example.com`, provide TLS 1.3, TLS 1.2, and `h2`、`http/1.1` Two application protocol options.

Full TLS record length 517 byte caught, starting with:

```text
16 03 01 02 00    01 00 01 fc    ...
└─ TLS 记录头 ─┘ └─ 握手消息头 ─┘
     5 字节           4 字节
```

Here, every two Hexadecimal numerals means one. byte One. byte There are eight bits. `0x` is used below to indicate hexadecimal, e.g. the decimal value of `0x16` is 22.

Front 5  byte is TLS loghead:

| byte | Contents | What does that mean in this case? |
|---|---|---|
| `16` | Record Type | `0x16` for handshake records |
| `03 01` | Compatible Version Fields | Historical version encoding used for initial ClientHello records |
| `02 00` | Length of contents of follow-up records | `0x0200`, that is 512 byte. |

Next 4byte belonging to handshake message header:

| byte | Contents | What does that mean in this case? |
|---|---|---|
| `01` | handshake message Type | `0x01` for ClientHello |
| `00 01 fc` | ClientHello Text length | `0x0001fc`, that's 508 byte. |

So, the length of the record is:

```text
5 字节记录头 + 4 字节握手头 + 508 字节正文 = 517 字节
```

![Embedded structure for TLS records, handshake message and ClientHello text](images/96b5bb85a829b5f8.webp)

The TLS record will also be handed over to the TCP transfer. TCP organises message paragraphs according to sending and network conditions, one handshake message can arrive across multiple message paragraphs; the larger handshake message can also be carried by multiple TLS records. Receiver returns the message to the length of each layer, parsing the field.[See RFC 9293 § 3.7 for the relationship of the TCP to the applied data](https://www.rfc-editor.org/rfc/rfc9293.html#section-3.7).

## ClientHello Six Fields in Body

The text starts with `legacy_version`, in the following order. A variable length field will write the byte number of contents first and then specific content.

| Fields | Encoding Method | Main purpose |
|---|---|---|
| `legacy_version` | 2 byte | Keep old realized version encoding |
| `random` | 32 byte | client Random number of carrying this handshake |
| `legacy_session_id` | 1  byte Length plus 0-32  byte Contents| Keep session identifiers for compatible uses |
| `cipher_suites` | 2  byte Length, plus 2  byte Numbering| Provide password package list |
| `legacy_compression_methods` | TLS 1.3 is `01 00` | Keep compression field and fill in empty compression method |
| `extensions` | 2  byte Total length, multiple extensions| Carry domain name, version, key swap parameters |

See field definition [RFC 8446 §4.1.2](https://www.rfc-editor.org/rfc/rfc8446.html#section-4.1.2)OpenSSL also provided[Read the interface of the ClientHello field by item](https://docs.openssl.org/master/man3/SSL_CTX_set_client_hello_cb/).

### legacy_version: Version field reserved at original location

This field for TLS 1.3 `03 03`, the historical TLS 1.2 code. `legacy` means historical reservations, a position that continues to follow the old format to facilitate processing that has already taken place.

The client actually supported version is written in `supported_versions` extension. The TLS 1.3 encoding is `03 04`.

Therefore, reading this TLS.1.3 ClientHello will see `03 01` in the header, `03 03` in the body, and `03 04` in the extension list. The first two have compatible uses, and the version uses the list given in the extension.

### random: Random number of this handshake

client Generates 32 byte using a cryptography random number generator, in `random`. server also provides its random number in ServerHello.

These values go along with the news into the handshake record and participate in the summaries and verifications that follow. Each new value generated gives different handshake random input.

### legacy_session_id: Session identification for compatible uses

Use 1 for this field.  byte Description of content length. When the length is zero, the field retains the length byte; when the content is 32 byte, the encoded field totals 33 byte.

The compatibility mode for TLS 1.3 will use a non-empty session identifier, and server will echo it in ServerHello. In local examples, this item coincides with 33 byte.

### cipher_suites: Methods for listing data protection

Password package with 2  byte Number indicates. In TLS 1.3, the package determines the symmetric encryption algorithm used to protect the record, as well as the hash algorithm used for key derivatives and handshake summaries.

For example:

```text
13 01 → TLS_AES_128_GCM_SHA256
13 02 → TLS_AES_256_GCM_SHA384
13 03 → TLS_CHACHA20_POLY1305_SHA256
```

For the first example, AES-128-GCM is used to encrypt and authenticate records, and SHA-256 is used to calculate the corresponding key derivatives and handshake summaries. server selects one of the packages provided by client, returns by ServerHello. Numbering and package definition included [TLS Parameter Registration Table for IANA](https://www.iana.org/assignments/tls-parameters/tls-parameters.xhtml#tls-parameters-4)Yeah.

### legacy_compression_methods: Filling in empty compression methods

In TLS 1.3, the field code is:

```text
01 00
```

`01` That means there's one behind.  byte The content,`00` is the empty compression method. It follows the original message format.

### extensions: Disaggregate specific features

Many of the functions in the text are concentrated in the extension list. Each extension has its own type numbering, content length and content.

```text
扩展类型：2 字节
内容长度：2 字节
扩展内容：按照前面的长度读取
```

The recipient first reads the extension number to determine which function this function is and then removes the corresponding data by length. A total length of 2 byte is also available before the extension list to show how much of this whole expansion is byte.

## What do you do with the usual extensions?

![Use of SNI, versions, exchange groups, open shares, signature algorithms and ALPN](images/3cd611c86548a522.webp)

| Extension | Decimal Numbering | Can not open message |
|---|---:|---|
| `server_name`, commonly known as SNI | 0 | server name to be visited |
| `supported_groups` | 10 | Which key swaps are supported |
| `signature_algorithms` | 13 | Which signature algorithms are supported |
| `application_layer_protocol_negotiation`, short ALPN | 16 | Provide options for application protocols |
| `supported_versions` | 43 | Which TLS version is supported |
| `key_share` | 51 | Public key exchange of data ready |

Extension numbering can be [TLS extended registration form for IANA](https://www.iana.org/assignments/tls-extensiontype-values/tls-extensiontype-values.xhtml)medium query.

### SNI: Tell server Which is it? domain name

The same IP can carry multiple websites. client first connects to this IP and then states through SNI the name of the person it intends to visit, such as `example.com`.

The server can select the site configuration and corresponding certificate accordingly. SNI in normal ClientHello appears explicitly, and the device that passes this path can also read the name.[Use and structure of SNI see RFC 6066 § 3](https://www.rfc-editor.org/rfc/rfc6066.html#section-3).

### supported_versions: List of actual prepared versions of the consultations

The local example is expanded to include:

```text
04 03 04 03 03
```

The first `04` indicates that the list of versions is 4 byte. Each two in the back.  byte is a version:`03 04` This means TLS 1.3,`03 03` represents TLS 1.2.

 server Returns after TLS 1.3 in ServerHello's same name extension `03 04`.

### supported_groups and key_share: Options first, with consultation material

`supported_groups` lists key exchange groups supported by client, such as X25519, secp256r1. The group specifies the mathematical parameters and method of calculation used for the key exchange.

`key_share` Carrying ready public share. Each includes group numbers, data length and publicly available data. Use X25519 for local examples, public data length 32 byte.

In the X25519 exchange case, client generates temporary private key locally and puts the corresponding public share in ClientHello. server Generates its own temporary private key and public share, placing it in ServerHello.

 client Join yourself. private key and server It is not a secret to the public calculation of the share. server Join yourself. private key and client The public share is calculated accordingly, and both parties are given the same secret values. TLS then generates communication key in different directions and at different stages using key derivative functions and handshake records.

### signature_algorithms: Indicate which identity signatures are supported

client lists here signature algorithms such as ECDSA and RSA-PSS corresponding signature options.

server selects a mutually supported option in the certificate authentication process and signs the certificate corresponding private key against the handshake record. client Verifys the signature with public key in certificate and checks the service 's ability to use private key.

The key exchange group is responsible for the consultation of secrets, the password package for data protection and corresponding hash and the signature scheme for signatures in identification. They are placed in corresponding fields or extensions.

### ALPN: Decide which application protocol to use later

client can list `h2` and `http/1.1` in ALPN for HTTP/2 and HTTP/1.1, respectively.

server selects one of them. In TLS.1.3 handshake, the server 's ALPN selects to return via encrypted EncryptedExtensions. After handshake is completed, the parties exchange HTTP data according to the selected agreement.[See RFC 7301 for basic definition of ALPN](https://www.rfc-editor.org/rfc/rfc7301.html), see the location of the message in TLS 1.3 [RFC 8446 §4.2](https://www.rfc-editor.org/rfc/rfc8446.html#section-4.2).

## Split a SNI data by byte

SNI extension for local example totals 20 byte:

```text
00 00  00 10  00 0e  00  00 0b  65 78 61 6d 70 6c 65 2e 63 6f 6d
```

Read it sequentially:

| byte | Meaning |
|---|---|
| `00 00` | Extension Type 0, i.e. `server_name` |
| `00 10` | Extended content length 16 byte |
| `00 0e` | Internal name list length 14 byte |
| `00` | Name Type is `host_name` |
| `00 0b` | Name Length 11 byte |
| 11 byte behind | Encoding for character `example.com` |

The name length of 11 byte, plus 1 byte name type and 2 byte name length, makes a list of 14 byte; add a list of its own 2 byte length to be an extension of 16 byte; the outermost addition is the extension type and extension length, which together account for 4 byte.

ClientHello captured locally can be added to the text by the same method:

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

of which the password package field contains 2  byte Length and 62  byte numbered lists;extended fields contain 2  byte Total length and 373  byte Expanding data. This example has 12 extensions, with padding content of 182 byte.

padding Resize ClientHello to the required size with zero byte fill messages, as defined [RFC 7685](https://www.rfc-editor.org/rfc/rfc7685.html). The length of ClientHello changes when the type of extension and the number of content changes.

## When server requests additional parameters, it will be sent again ClientHello

client sometimes lists support for one exchange group, but provides a public share for the other. When server selects the former, the required exchange group can be specified through HelloRetryRequest.

Once client is received, prepare the corresponding share of the public, update `key_share`, and send a second ClientHello. The server can also attach data to an `cookie` extension, and client returns the data in the second ClientHello.

ClientHello will also be used for session restoration. TLS.1.3 Carrying the marking and authentication data required to restore the session through extensions such as `pre_shared_key`, which are placed at the end of the extended list.

## ECH How to Protect the name in ClientHello

client and service enable ECH, i. e. Encrypted ClientHello, client constructs two ClientHello inside and outside.

The inner layer is called ClientHelloInner and contains parameters such as the real server name that needs to be protected. The outer layer is known as ClientHelloOuter, carrying public information for access nodes, and an ECH extension with inner encryption content.

Receives node using corresponding key to untangle inner message and continues processing handshake. The viewer on the path sees the outer layer message and the connection destination IP, while the inner layer name is secured by encryption.[See RFC 9849 § 3.2 for ECH structure](https://www.rfc-editor.org/rfc/rfc9849.html#section-3.2).

## View ClientHello in packet capture

Open the packet capture file in Wireshark, enter a display filter:

```text
tls.handshake.type == 1
```

Select the matching result and expands the `Handshake Protocol: Client Hello` in the TLS protocol tree to view random numbers, packages and extensions. SNI, ALPN, version list and `key_share` each have their own nodes. Field name see [Wireshark TLS display filter document](https://www.wireshark.org/docs/dfref/t/tls.html).
