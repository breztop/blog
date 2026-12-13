---
title: 用偏特化匹配指针、数组和类型关系
date: '2026-11-02T21:16:41+08:00'
draft: false
author: 微风中的快乐
description: 偏特化不只是填死部分参数。用 T*、T[]、T[N] 和 same_v<T,T>，理解类型模式的匹配与边界。
tags:
- C++
- 偏特化
- 类型特征
- 指针
- 数组
categories:
- 编程语言
series:
- C++ 模板
series_no: 7
---

全特化可以照顾 `int`。可如果需求是“所有指针都走另一套规则”，逐个列举具体类型就不现实了。

**偏特化保留模板参数，同时让匹配模式更具体。** 本篇使用 C++17 写法。

## 01 / 只有一个参数，也能偏特化

```cpp
template<class T>
struct Box {
    static constexpr const char* kind = "value";
};

template<class T>
struct Box<T*> {
    static constexpr const char* kind = "pointer";
};
```

第二份定义要求实际类型具有 `T*` 结构。它覆盖一整类指针类型，但指向的类型仍然需要推导。

对于 `Box<int*>`，偏特化中的 `T` 被推导为 `int`。对于 `Box<double*>`，它被推导为 `double`。

因此，“偏特化就是把多个参数填死一部分”只是常见情况，**不是完整定义**。一个参数也能通过结构约束变得更具体。

## 02 / const 放在哪一层，会影响匹配

沿用上面的 `Box`：

```cpp
Box<int*>        a; // pointer
Box<const int*>  b; // pointer
Box<int* const>  c; // value
Box<int&>        d; // value
```

`const int*` 是“指向只读整数的指针”，可以让偏特化内部的 `T` 等于 `const int`。

`int* const` 则是“指针对象自身只读”。在这组定义里，它不匹配 `T*`，会使用主模板。

类型模式看的是结构，不能只看到一个星号就认定会命中。



## 03 / 数组要区分有没有已知边界

```cpp
#include <cstddef>

template<class T>
inline constexpr const char* shape = "other";

template<class T>
inline constexpr const char* shape<T*> = "pointer";

template<class T>
inline constexpr const char* shape<T[]> = "unknown-bound array";

template<class T, std::size_t N>
inline constexpr const char* shape<T[N]> = "known-bound array";
```

`T[]` 匹配未知边界数组，`T[N]` 匹配已知边界数组，并推导出长度 `N`。

```cpp
// shape<char[]>   是 "unknown-bound array"
// shape<float[5]> 是 "known-bound array"
// shape<float*>   是 "pointer"
// shape<float>    是 "other"
```

如果删掉 `T[N]` 版本，`float[5]` 就会回到 `other`，不会改去匹配 `T[]`。

## 04 / 这里不会自动把数组变成指针

函数按值传参时，数组经常发生向指针的调整或转换。现在我们讨论的是：**直接把一个数组类型作为模板类型实参**。

```cpp
using Array = float[5];
// shape<Array> 仍然使用已知边界数组偏特化
```

不要把函数调用语境里的经验，直接套到模板类型匹配上。具体有没有类型调整，需要先看当前语境。

## 05 / 偏特化还能表达“两个类型相同”

```cpp
template<class T, class U>
inline constexpr bool same_v = false;

template<class T>
inline constexpr bool same_v<T, T> = true;
```

主模板默认返回 `false`。偏特化在两个位置使用同一个 `T`，要求两个实参相同。

```cpp
// same_v<int, int>       是 true
// same_v<int, double>    是 false
// same_v<int, const int> 是 false
```

最后一行提醒我们：这里要求类型完全相同，不会自动忽略 `const`。



## 06 / 教学实现与标准库接口

上面的 `same_v` 是自定义教学例子，用来展示模式关系。生产代码里可以直接使用标准库的 `std::is_same_v`，并包含 `<type_traits>`。

不要把教学实现写进 `std` 命名空间，也不要为了展示机制去替换标准库设施。

## 07 / 匹配之后，还要比较规则

没有偏特化匹配，就使用主模板；只有一份匹配，使用这一份；多份都匹配，则需要比较谁更特化。

如果无法选出唯一更特化的一份，这次使用会产生歧义。下一篇用“第一项是 void”与“第二项是指针”的交集，解释这个问题。

参考：[C++ 标准工作草案：偏特化](https://eel.is/c++draft/temp.spec.partial)、[类型特征关系查询](https://eel.is/c++draft/meta.rel)。文中示例为讲解片段，未进行编译执行。
