---
title: Ambiguous Matches, Concepts and Nested Templates
date: '2026-11-13T21:03:19+08:00'
draft: false
author: 微风中的快乐
description: What happens when several partial specializations match? Explore ordering, constraints and nested member templates.
tags:
- C++
- Partial Specialization
- Concepts
- Template Ambiguity
- Member Templates
categories:
- Programming Languages
series:
- C++ Templates
series_no: 8
machineTranslated: true
---

Understands `T*` and `T[N]`, and also addresses a real problem:**The same group of argument, possibly simultaneously matching more copies of partial specialization.**

This article can be expressed by looking at the C++17 intersection of matching and then adding the C++20 binding.

## 01 / Two rules may overlap

```cpp
template<class T, class U>
struct X {};

template<class U>
struct X<void, U> {};

template<class T, class U>
struct X<T, U*> {};
```

One rule requires `void` first and the other requires pointer.

`X<void, int>` only matching Article 1, `X<int, double*>` only matching Article 2. But `X<void, int*>` both matching.

In this set of definitions, two partial specializations are covered, and one more specialization than the other cannot be selected. There is ambiguity about the need for a complete type of use.

## 02 / Add a more specific rule for the intersection

```cpp
template<class U>
struct X<void, U*> {};

X<void, int*> resolved;
```

Put it behind the previous set of statements. New rules meet both "first is void" and " second is pointer" to handle overlapping areas.

This is not "the front of the back."** partial specialization More dependent. matching and the order of order, not the order in which the code appears.**

When there is an increasing convergence, template can also be redesigned to make rules mutually supportive and to reduce the need for readers to calculate overlaps in their minds.



## 03 / Constraint can also make partial specialization more restrictive

The following C++20 is required:

```cpp
#include <concepts>

template<class T>
inline constexpr const char* category = "other";

template<std::integral T>
inline constexpr const char* category<T> = "integral";
```

 primary template and partial specialization  argument It looks like it's all in form. `T`The latter, however, adds integer constraints.

So, it's true that we're bound here. **variable template partial specialization**. `category<int>` uses it, `category<double>` uses primary template.

The same idea applies to class template. To be distinguished from the bound function template overload in Book 2:**Declarations are made to different objects and syntax classifications.**

## 04 / binding comparison cannot be limited to conditions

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

This example clearly states, by reusing `std::integral` with the naming concept, “to continue to add limits to the integer condition”.

It is not possible to generalize constraints as “more conditionality” or to judge the logical relationship between the two conditions on the basis of natural language alone. The criteria regulate the binding and include a more regulated relationship.

In actual codes, the concept of renaming is usually easier to express, maintain and read.



## 05 / Embedded template first split the outer and inner layers

The embedded example of the original text needs to fill the declaration level. The outer layer parameters are retained and partial specialization for the inner layer `Pair`:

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

The outer layer is still `T, N`, the inner layer limits `Key` to `int`, and retains `Value`. So here are two different template parameter lists.

If the need is to " change the rules only in `Container<int,10>` " , the clearer course of instruction is to state the outer layer explicit specialization, and then the member template and its partial specialization instead of omitting the level and directly spelling the qualifying name.

## 06 / Do not use two floors of template as a portal

Visible explicit specialization a class template Members function template , may be required to be visible specialization On all levels. `template<>`. However, the layer of the parameter is retained, using the corresponding non-empty template parameter list.

The outer layer category of already visible explicit specialization has another set of generic membership definitions. List before judgement: Is the outer layer still template? Are there still parameters in the inner layer? Which entity is the custom now?

In addition, the definition in header file, the visibility of statements made prior to the first instantiation and incomplete type requirements still need to be complied with.

## 07/ Four, look back at the code with three steps.

Step one, look at the custom object: function, class, or variable? function template does not support partial specialization.

Step two, look at argument: Are you sure about all of them or are you keeping a mode to deduction?

Step three, look at the selection rule: function overloading parsing or partial specializationmatching for class, variable template? Are there any unresolved intersections between the rules?

Dismantling these three things, `template<>`, `T*` and `requires` will be in place.

References:[C++ Standard working draft: partial specialization and membership](https://eel.is/c++draft/temp.spec.partial)、[Constraint Sequence](https://eel.is/c++draft/temp.constr.order)、[Show specialization and Embedded Levels](https://eel.is/c++draft/temp.expl.spec). The example has been verified by the rules and has not been compiled and implemented.
