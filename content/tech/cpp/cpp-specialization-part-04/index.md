---
title: 匹配歧义、concepts 与嵌套模板
date: '2026-11-13T21:03:19+08:00'
draft: false
author: 微风中的快乐
description: 两条偏特化同时命中时，不能靠书写顺序决定。补全规则交集，再看 C++20 约束与嵌套成员模板的声明层次。
tags:
- C++
- 偏特化
- Concepts
- 模板歧义
- 成员模板
categories:
- 编程语言
series:
- C++ 模板
series_no: 8
---

理解了 `T*` 和 `T[N]`，还要处理一个现实问题：**同一组实参，可能同时匹配多份偏特化。**

本篇先看 C++17 就能表达的匹配交集，再补充 C++20 的约束写法。

## 01 / 两条规则可能互相重叠

```cpp
template<class T, class U>
struct X {};

template<class U>
struct X<void, U> {};

template<class T, class U>
struct X<T, U*> {};
```

一条规则要求第一项是 `void`，另一条要求第二项是指针。

`X<void, int>` 只匹配第一条，`X<int, double*>` 只匹配第二条。但 `X<void, int*>` 两条都匹配。

在这组定义里，两条偏特化互有覆盖，不能选出一份比另一份更特化的定义。需要完整类型的使用会出现歧义。

## 02 / 为交集补一条更具体的规则

```cpp
template<class U>
struct X<void, U*> {};

X<void, int*> resolved;
```

把它接在前面那组声明后面。新增规则同时满足“第一项为 void”和“第二项为指针”，能处理重叠区域。

这不是“后面的覆盖前面的”。**偏特化的比较依赖匹配和偏序规则，不是代码出现的先后顺序。**

交集越来越多时，也可以重新设计模板，让规则互斥，减少需要读者在脑中计算的重叠。



## 03 / 约束也能让偏特化更受限

下面需要 C++20：

```cpp
#include <concepts>

template<class T>
inline constexpr const char* category = "other";

template<std::integral T>
inline constexpr const char* category<T> = "integral";
```

主模板与偏特化的实参形式看起来都是 `T`，但后者增加了整数约束。

因此，这里确实是受约束的**变量模板偏特化**。`category<int>` 使用它，`category<double>` 使用主模板。

同类思路也适用于类模板。要和第 2 篇的受约束函数模板重载区分：**声明的对象不同，语法分类也不同。**

## 04 / 约束比较不能只数条件

```cpp
#include <concepts>

template<class T>
concept SmallIntegral =
    std::integral<T> && (sizeof(T) <= 4);

template<class T>
void send(T) {}

template<std::integral T>
void send(T) {}

template<SmallIntegral T>
void send(T) {}
```

这个例子通过命名概念复用 `std::integral`，清楚地表达“在整数条件上继续增加限制”。

不能把约束比较概括成“条件更多的优先”，也不能只靠自然语言判断两个条件的逻辑关系。标准会对约束进行规范化，并按规定比较包含关系。

实际代码中，复用命名概念通常更便于表达、维护和阅读这些关系。



## 05 / 嵌套模板先分清外层和内层

原稿的嵌套示例需要补清声明层次。下面先保留外层参数，再对内层 `Pair` 做偏特化：

```cpp
#include <cstddef>

template<class T, std::size_t N>
struct Container {
    template<class Key, class Value>
    struct Pair {};
};

template<class T, std::size_t N>
template<class Value>
struct Container<T, N>::Pair<int, Value> {
    static constexpr bool int_key = true;
};

using P = Container<int, 10>::Pair<int, double>;
```

外层仍然是 `T, N`，内层把 `Key` 限定为 `int`，保留 `Value`。因此这里有两份不同作用的模板参数列表。

如果需求是“只在 `Container<int,10>` 里改变规则”，更清楚的教学路线是先完整声明这个外层全特化，再声明其中的成员模板及其偏特化，而不是省略层次后直接拼接限定名。

## 06 / 别把两层 template<> 当口诀

显式全特化一个类模板的成员函数模板时，可能需要为被显式特化的各层写 `template<>`。但仍保留参数的层，使用相应的非空模板参数列表。

已经显式全特化的外层类，其普通成员定义又有另一套写法。判断前先列出：外层是否仍是模板？内层是否仍有参数？现在定制的是哪一个实体？

此外，头文件中的定义、首次实例化之前的声明可见性、不完整类型要求，都仍然需要遵守。

## 07 / 四篇之后，用三步回看代码

第一步，看定制对象：函数、类，还是变量？函数模板不支持偏特化。

第二步，看实参：全部确定，还是保留一种待推导的模式？

第三步，看选择规则：是函数重载解析，还是类、变量模板的偏特化匹配？规则之间有没有未处理的交集？

把这三件事拆开，`template<>`、`T*` 和 `requires` 就会各归其位。

参考：[C++ 标准工作草案：偏特化及成员](https://eel.is/c++draft/temp.spec.partial)、[约束偏序](https://eel.is/c++draft/temp.constr.order)、[显式特化与嵌套层次](https://eel.is/c++draft/temp.expl.spec)。示例已进行规则核对，未编译执行。
