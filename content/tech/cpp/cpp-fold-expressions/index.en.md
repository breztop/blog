---
title: 'C++17 Fold Expressions: Ellipses, Parentheses and Empty Packs'
date: '2026-11-16T22:42:29+08:00'
draft: false
author: 微风中的快乐
description: Read unary and binary folds and see what happens when the parameter pack is empty.
tags:
- C++
- C++17
- Fold Expressions
- Variadic Templates
- Templates
categories:
- Programming Languages
series:
- C++ Templates
series_no: 9
machineTranslated: true
---

Variable parameter template can receive a set of parameters. Next, we often have to export them, calculate their sum, or check whether they meet the same conditions.

**fold expression of C++17, expands the parameter pack into an expression using a combined rule.** The key to reading it is to recast the ellipsis into specific brackets.

## 01 / Distinguishing parameter pack with Operators

```cpp
template<class... Args>
auto sum(Args... args) {
    return (0 + ... + args);
}

// sum(1, 2, 3)
// 展开为：((0 + 1) + 2) + 3
```

`args` is the parameter pack to be expanded, `+` is the operator for connecting elements, and `0` does not contain the parameter pack initial expression. The syntax of the outer brackets belonging to fold expression cannot be deleted directly.

This does not limit that parameters must be integer. The effectiveness of each step and the type of result will still depend on the actual number of operations and operators.

## 02 / 4 forms: first look at the initial value and then look at the direction of the union

Record three package elements as `a`, `b`, `c` and start-up as `init`:

```cpp
// 一元左折叠
(... op pack)
// ((a op b) op c)

// 一元右折叠
(pack op ...)
// (a op (b op c))

// 二元左折叠
(init op ... op pack)
// (((init op a) op b) op c)

// 二元右折叠
(pack op ... op init)
// (a op (b op (c op init)))
```

This is a grammar signal, `op` and `pack` need to be replaced with a real operator and an parameter pack. In binary folds, both sides of the ellipsis must be used**Same operator**.



## 03/ Subtract to see the difference between right and left

```cpp
template<int... I>
inline constexpr int left_sub = (... - I);

template<int... I>
inline constexpr int right_sub = (I - ...);

// left_sub<10, 3, 2>  → (10 - 3) - 2 → 5
// right_sub<10, 3, 2> → 10 - (3 - 2) → 9
```

**Left and right are expressions of integration structures that are not universally sought-after guarantees.** When it comes to side effects, the sorting rules of the particular operator are also to be looked at; do not simply interpret "right folding" as all actions are executed from right to left.

## 04 / Empty package: which operations have default answers

Flank parameter pack, a dollar folding is only possible with the following three types of default:

- `&&`:`true`.
- `||`:`false`.
- `,`: `void()`, a valueless expression.

There is no empty package result for a dollar `+`, `*` etc. If the business needs to support an empty package, the appropriate initial value can be given in a visible form:

```cpp
template<int... I>
inline constexpr int sum = (0 + ... + I);

template<int... I>
inline constexpr int product = (I * ... * 1);

// sum<>       → 0
// product<>   → 1
// product<2, 3, 4> → 24
```

The starting value not only handles empty bags, but also participates in the follow-up type and overload selection. Numeric zero, integer zero and string objects cannot be exchanged without distinction.

## 05 / Print: Comma is responsible for each output

```cpp
#include <iostream>

template<class... Args>
void print(const Args&... args) {
    ((void)(std::cout << args << ' '), ...);
}

// print("luse", 1, 1.2);
// 输出按参数顺序进行，末尾也有空格
```

Each element forms an output expression and is connected by commas. Converts to `void` to use clearly the built-in comma operator.

Internal comma ensures that left operations are completed before right operations. Therefore, even if one dollar is used for right folding, the output is done in the order of parameters.

## 06 / Type judgement: multiple conditions converge into one result

```cpp
#include <type_traits>

template<class First, class... Rest>
inline constexpr bool all_same =
    (std::is_same_v<First, Rest> && ...);

// all_same<int, int, int>    → true
// all_same<int, double, int> → false
// all_same<int>             → true
```

It compares `First` with each of the `Rest` types and combines the boolean results with logic.

`Rest` of `all_same<int>` is empty, using the result of an empty `&&` folding `true`. `all_same<>` lacks the necessary `First`, not the same thing.

Inner `&&` has short circuit behaviour, but**Short circuits do not automatically legalize an invalid template expression**. Syntax and type check, templateinstantiation is understood separately from running-time demand.



## 07 / Stringinging: Create a real string object first

The following achievements are first created and then added to the sequence:

```cpp
#include <string>

template<class... Args>
std::string concatenate(const Args&... args) {
    std::string out;
    (out.append(args), ...);
    return out;
}

// concatenate("Hello", " ", "World")
// → "Hello World"
// concatenate() → 空字符串
```

This requires that each argument be accepted by `std::string::append`. It does not support any type of generic formatting function.

Do not hand the string square to `+` for folding, and believe that adding `""` to the tail will surely fix it: the literal volume is usually converted to pointer, two of which pointer cannot be added. Makes it easier to see behaviour by involving a string object in the operation or by adding it to the pattern as above.

## 08/ Expand in compile time, operation not necessarily in compile time

templateinstantiation creates a specific expression, but whether the desired value occurs in compile time depends on whether the context and expression are used to meet the constant expression requirements.

Constants are required and suitable for compile time; standard output is usually run-time behaviour. fold expression is, first and foremost, a simple expression that does not automatically equal “zero cost” or “fast cost”.

When you read the code, you ask four things in turn:**Where's the bag? How do you combine the brackets? What about the empty bag? What does the operator actually do?**

References:[Standard working draft: fold expression](https://eel.is/c++draft/expr.prim.fold)、[parameter pack Expand and Fold](https://eel.is/c++draft/temp.variadic)、[Adding Operations Requirements](https://eel.is/c++draft/expr.add). The example in the text is a presentation session, which was not compiled and executed.
