---
title: Function Template Specialization, Overloading and requires
date: '2026-10-31T23:44:20+08:00'
draft: false
author: 微风中的快乐
description: An overload enters the candidate set. An explicit specialization supplies a definition. Which one does the compiler use?
tags:
- C++
- Function Templates
- Explicit Specialization
- Overloading
- Concepts
categories:
- Programming Languages
series:
- C++ Templates
series_no: 6
machineTranslated: true
---

“Special treatment for a certain type of treatment”, is a need. **explicit specialization, overload, constraints, are different mechanisms to achieve demand.**

And this one, with similar small examples, separates them. Base example uses C++17; `std::integral` example requires C++20.

## 01 / Real function template explicit specialization

```cpp
template<class T>
const char* kind(T) {
    return "generic";
}

template<>
inline const char* kind<int>(int) {
    return "int specialization";
}

// kind(7) 使用整数全特化
// kind(2.5) 使用主模板的 double 版本
```

The `template<>` here explicitly introduces the visible specialization. `kind<int>` corresponds to existing `kind`primary template, function parameter with matching.

The template argument list for function templateexplicit specialization can be omitted in a statement suitable for deduction; it can be clearly written at the time of teaching and it is easier to see which group of arguments it should be.

## 02/ Normal overload Adds a candidate function

```cpp
template<class T>
const char* pick(T) {
    return "template";
}

inline const char* pick(int) {
    return "ordinary overload";
}
```

The integer version does not have `template<>`, it is a normal function overloading.

In this set of definitions, `pick(7)` selects a normal function; writing as `pick<>(7)` clearly requires an template call, and the normal function does not participate in this template candidate selection.

This suggests that while both can handle the whole number, they differ in the form of the pool of candidates and the call.

## 03/ / requires Example is binding overload

```cpp
#include <concepts>

template<class T>
int score(T) {
    return 0;
}

template<std::integral T>
int score(T) {
    return 1;
}

// score(7)   是 1
// score(2.5) 是 0
```

There are two function template. The second requirement `T` meets the integer concept is a more bound overload.

In this simple example, the integer calls the second option, the floating point calls the first option.

**It cannot be called function template explicit specialization because it only accepts one type.** Similarly, two examples of `requires` limiting plus or minus behaviour in the original text should be called function template overload bound.



## 04 / explicit specialization Not Independently Add overload Candidate

The order of the definitions is deliberately arranged:

```cpp
template<class T>
const char* route(T) {
    return "value";
}

template<>
inline const char* route<int*>(int*) {
    return "specialized value";
}

template<class T>
const char* route(T*) {
    return "pointer";
}
```

When the intermediate explicit specialization declaration appears, pointer overload has not been declared, so it is the first primary template to be received by value.

Call now:

```cpp
int* p = nullptr;
// route(p) 选择指针主模板，结果是 "pointer"
```

function overloading chooses first to compare the relevant primary template candidates. The intermediate explicit specialization will not be an independent candidate to beat the pointertemplate behind.

Therefore, do not put "A normal function"  explicit specialization  →  partial specialization  →  primary template ”backwards a generic priority table. Such a table mixes different mechanisms.



## 05 / function template not supported partial specialization

```cpp
template<class T>
void inspect(T) {}

template<class T>
void inspect(T*) {}
```

These two declarations are overload relationships. The second is not function template partial specialization.

If the need is to select the processing function according to the pointer, integer, container, etc., consider function overloading and the constraint first; if an compile time branch in function body is required, `if constexpr` may also be considered.

## 06/ Member function template has two layers of parameters

```cpp
template<class T>
struct A {
    template<class U>
    void f(U) const {}
};

template<>
template<>
inline void A<int>::f<double>(double) const {}
```

This example assigns the outer layer `T` to `int`, the inner layer `U` to `double`, and therefore writes two layers `template<>`.

Do not promote it as "all nested template written twice." The outer layers of explicit specialization and the inner layers of the parameters that are still retained need to be judged separately at the actual level. Book 4 of the series will read the nest class template.

## 07 / Write function customize before judging mechanism

For a group of argument replacements, function template is defined as explicit specialization; adding another callable candidate is overload; limiting an function template acceptable argument is a constraint.

The original needs could be similar, and the grammar and selection rules would remain separate. The next class template and variable template to truly support partial specialization.

References:[C++ Standard working draft: visible specialization](https://eel.is/c++draft/temp.expl.spec)、[function template overload Parsing](https://eel.is/c++draft/temp.over)、[Precedence of constraints](https://eel.is/c++draft/temp.constr.order). Example is checked against the rules and is not compiled and executed.
