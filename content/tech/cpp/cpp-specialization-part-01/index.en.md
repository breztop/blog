---
title: Explicit Specialization for a Specific Type
date: '2026-10-27T22:46:16+08:00'
draft: false
author: 微风中的快乐
description: A separate definition for one set of template arguments raises questions about member definitions, declaration order and inline variables.
tags:
- C++
- Templates
- Explicit Specialization
- Generic Programming
categories:
- Programming Languages
series:
- C++ Templates
series_no: 5
---

One template can handle many types. Sometimes, though, **one particular set of template arguments needs a different definition**.

Suppose the default label is `other`, but you want a special label for `int`. That’s a good place to start with explicit specialization.

> These four articles cover explicit specialization, function specialization and overloading, partial specialization, and finally ambiguity, constraints and nesting. The first two accompany the first video and the last two accompany the second.

## 01 / The primary template describes the general case

```cpp
template<class T>
struct Label {
    static constexpr const char* name = "other";
};
```

`T` is a type parameter. When you use `Label<double>`, the compiler substitutes `double` into this general definition.

Here `name` is a static constant data member. Under C++17 and later, the rules used in these examples, it is also implicitly `inline`.

## 02 / A full specialization specifies every argument

```cpp
template<>
struct Label<int> {
    static constexpr const char* name = "int";
};

// Label<int>::name    是 "int"
// Label<double>::name 是 "other"
```

Look in two places. The `template<>` at the front has an empty template parameter list. The `Label<int>` that follows specifies the argument.

**There are no template parameters left to fill in at this level.** That’s why we call it a full specialization. If the primary template takes two type parameters, the specialization must specify both, as in `Pair<int, double>`.

The type argument selects the definition. There’s no runtime type check and no guarantee of a speedup.



## 03 / A full class specialization is a separate definition

```cpp
template<class T>
struct Box {
    void common() {}
};

template<>
struct Box<int> {
    int value = 0;
    void extra() {}
};
```

`Box<int>` does not automatically get `common()`. Specialization creates no inheritance relationship between these definitions.

A specialization can have different members, layout and interface. If generic code relies on a common interface, you have to maintain it yourself.

> Quick check. Can we use `Box<int>{}.common()`? With these definitions, no. The integer specialization has no such member.

## 04 / Variable templates can also be fully specialized

A variable template can map types to values. A full specialization replaces the definition for one particular type.

```cpp
template<class T>
inline constexpr const char* type_name = "?";

template<>
inline constexpr const char* type_name<int> = "int";

template<>
inline constexpr const char* type_name<void> = "void";
```

`type_name<char>` uses the primary template. `type_name<int>` uses the full specialization for integers.

Variable templates arrived in C++14. The inline variables in this example require C++17.

## 05 / A specialization needs its own specifiers

For explicit specializations of function and variable templates, **the specialization’s own declaration** determines properties such as `inline` and `constexpr`.

A primary template declared `inline constexpr` doesn’t confer those properties on its full specialization. The variable example spells them out on each definition so we can use them in a header.

It also makes little sense to ask whether a class itself is constexpr. Be clear about whether you mean a function, a variable or a class member.



## 06 / Declaration order matters

Declare the primary template first, then the specialization. Declare the specialization before the first use that would cause implicit instantiation. In a program with several translation units, the declaration must be visible wherever such a use occurs.

```cpp
template<class T> struct Record;
template<> struct Record<int>;

Record<int>* p = nullptr; // 可以：指向不完整类型
// Record<int> value;     // 此处不能创建对象

template<>
struct Record<int> {
    int value = 0;
};
```

At this point `Record<int>` has been declared but not defined. You can declare a pointer to an incomplete type, but creating an object requires the complete definition.

## 07 / How to recognize a full specialization

When reading a definition, first ask **whether every template argument at this level has been specified**.

If so, check whether `template<>` connects it to an existing template. That will usually identify an explicit full specialization.

Next, we’ll untangle three easily confused ideas — explicit specialization of function templates, ordinary function overloading and `requires` constraints.

References in the C++ working draft include [explicit specialization](https://eel.is/c++draft/temp.expl.spec) and [static data members](https://eel.is/c++draft/class.static.data). The examples are illustrative and haven’t been compiled or run. The code diagrams were created for this series.
