---
title: Why Does Yamada’s Website Show an Administrator’s Notice?
date: '2026-11-05T21:49:14+08:00'
draft: false
author: 微风中的快乐
description: Yamada opens a bookstore, but visitors get a notice from someone else. Follow the request through HTTP, HTTPS and network interception.
tags:
- HTTP
- HTTPS
- Network Interception
- Domain Names
categories:
- Computer Networks
machineTranslated: true
---

In the story, Yamada, a shop was rented in a small town commercial park, and a bookshop was opened.

Friends Sato want to see. He checked the address and went to the entrance to the park, but was given a notice by the administrator Nakamura: “Be advised to complete the registration of the park before receiving visitors. ”

 Yamada I was waiting for someone in the store. Sato The news came from Nakamura .

You buy clouds server, install websites and access domain name, but you see the cloud vendor's notice page, as well:**The request was taken on the way and the reply came from the intermediate equipment.**

The bookshop is a website, the rented shop is a cloud server and the park gate is a web portal for cloud producers.

## We'll find the address, we'll have to pass through the park gate.

Sato found “Yamada Bookshop in Building 3”, and knew where to go. DNS is like an address book: the browser uses domain name to find the IP address and then initiates the connection to this address.

Visit the Yamada website, go this way:

```text
浏览器 → 云厂商的接入网络 → 云服务器 → 网站程序
```

Yamada store, Nakamura gate. You manage the server system and website program, and the cloud vendor manages the front network. Requests to pass through the entrance may be cleared, transferred to other services or stopped outside the entrance.

DNS will help you find your address, and then you'll have to cross this door.

## The HTTP request says domain name you're going to visit.

When accessing `http://example.com/`, a simplified HTTP/1.1 request length is:

```http
GET / HTTP/1.1
Host: example.com
```

`Host` tells each other that I'm going to visit `example.com`, which is like the note that says, "I'm looking for the Yamada Bookshop." The same IP can carry multiple sites, and server can distinguish by this field who the visitors are looking for.[HTTP Protocol description for Host](https://www.rfc-editor.org/rfc/rfc9110.html#section-7.2)

Normal HTTP is like an open postcard where the device can read domain name and request content and decide how to handle it according to access status such as website filing.[Ali Yun's filing block.](https://help.aliyun.com/zh/icp-filing/basic-icp-service/web-site-for-the-record-to-block-1)It's just one of these.

Nakamura looks at the postcard and knows who Sato wants. He checked the register and returned a notice of the park. Yamada was waiting in the shop and the visitors were stopped at the door.

The intermediate device may be used to send a request not passing the inspection to the alert service, which returns to the notice page. The alert service took over the visit at the web portal.

The intermediate device returns the HTTP notification page directly, and the browser displays it as a web page. The address bar can also keep the original domain name. If the device returns a jump command, the browser will access the new address as instructed.



## HTTPS One more step: prove who you are first.

When you visit `https://example.com/`, the browser and the other party first create an TLS secure connection and exchange HTTP requests and web content in the connection.

The other party is required to show this domain name certificate and prove that it holds the private key matching. The browser checks certificate for credibility, domain name for matching and, after checking, creates an encrypted channel between the parties.[HTTPS Identification Rules](https://www.rfc-editor.org/rfc/rfc9110.html#section-4.3.4)

Sato this time confirm that he is receiving Yamada and then make an appointment with him for key. This passage only receives information that is verified and encrypted.

The intermediate device wants to insert the notification page into the HTTPS connection, first through the domain name identification and then send data using the key connection.

Once the connection is established, the data also has a completeness check. The intermediate device changes the contents without permission, and the browser detects an anomaly, misreporting or interruption of connection.[TLS Identification and Data Protection](https://www.rfc-editor.org/rfc/rfc8446.html#section-1)

Jump command also responds to HTTP, also sent through this encrypted channel.

## Message encrypted. Nakamura can still close.

Encrypted messages pass through the Nakamura gate. He can shut the door directly and keep the communications at the entrance.

Network devices can still see the purpose of the connection IP and the port. handshake also contains an SNI to tell each other which domain name I want to visit. Normal SNI for express transmission.[SNI Norms](https://www.rfc-editor.org/rfc/rfc6066.html#section-3)

When ECH is enabled, the true domain name in handshake will also be encrypted, and the destination IP is still visible.[ECH Norms](https://www.rfc-editor.org/rfc/rfc9849.html#section-1)

Device can drop packet as a rule, cut connections, or refuse to continue handshake. The browser displays timeout, reset or fail to secure connection.

**HTTPS Protects the content of communications and the identity of the other party, and the Internet portal determines whether the connection will be released.**

## CDN, and why does the firewall show the HTTPS hint page?

Subsequently, Yamada commissioned Sasaki ' s service desk to receive and process communications on its behalf. Sato This time check the help desk for identification, create encrypted communications, and then contact the help desk Yamada.

CDN is an accelerated service for distributing content to local nodes. The configuration of domain name certificate and private key on CDN, website firewalls or load balance nodes would be equivalent to the authorization given to the help desk.

Browser first creates an HTTPS connection to this node. Node receives and decrypts the request. Contact your server. Encrypted channel ends here at node. This is called TLS termination. Ali Yun's. [WAF Access Document](https://www.alibabacloud.com/help/en/waf/web-application-firewall-2-0/user-guide/add-a-domain-name-to-waf), this step certificate configuration.

Sasaki receives requests from visitors and can deliver a copy of the certification notice. The authorized node in the network can also return the security authentication page or access the rejection page, as the browser's encrypted channel is attached to it.
