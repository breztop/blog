---
title: Matching Pointers, Arrays and Type Relationships with Partial Specialization
date: '2026-11-02T21:16:41+08:00'
draft: false
author: 微风中的快乐
description: Try T*, T[], T[N] and same_v<T, T> to see what a partial specialization can match.
tags:
- C++
- Partial Specialization
- Type Traits
- Pointers
- Arrays
categories:
- Programming Languages
series:
- C++ Templates
series_no: 7
machineTranslated: true
---

explicit specialization can take care of `int`. But it would not be realistic to list specific types on a case-by-case basis if the need was “all pointer take another set of rules”.

**partial specialization reserves template parameter, while making matching more specific.** This article is written in C++17.

## 01 / only one parameter, can also partial specialization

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

The second definition requires the actual type to have an `T*` structure. It covers an entire class of pointer type, but the type of direction still needs deduction.

For `Box<int*>`, `T` in partial specialization is deduction as `int`. For `Box<double*>`, it is deduction as `double`.

So, "partial specialization is just filling out a portion of the parameters" is just a common occurrence. **It's not a complete definition.**. A parameter can also become more concrete through structural constraints.

## 02 / const on which floor will affect matching

Follow `Box` above:

```cpp
Box<int*>        a; // pointer
Box<const int*>  b; // pointer
Box<int* const>  c; // value
Box<int&>        d; // value
```

`const int*` is "pointer point to read-only integer" so that `T` inside partial specialization is equal to `const int`.

`int* const` is "pointer objects read-only themselves." In this set, it is not matching`T*`, it uses primary template.

type pattern looks at the structure and cannot be judged to be hit by a single asterisk.



## 03/ array Distinguishing known boundaries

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

`T[]` matching Unknown boundary array, `T[N]` matching Known boundary array and deduction Out length `N`.

```cpp
// shape<char[]>   是 "unknown-bound array"
// shape<float[5]> 是 "known-bound array"
// shape<float*>   是 "pointer"
// shape<float>    是 "other"
```

If version `T[N]` is deleted, `float[5]` will return to `other`, and will not be changed to matching`T[]`.

## 04/ array not automatically turned here into pointer.

function when the value is passed on, array often changes or converts to pointer. Now we're talking about:**Directly use an array type as an template type argument**.

```cpp
using Array = float[5];
// shape<Array> 仍然使用已知边界数组偏特化
```

Don't put the experience of the function in the context of the terminologies directly to template Type matching Go on. Whether there are specific types of adjustments needs to be seen in the current context.

## 05 / partial specialization can also express "two different types"

```cpp
template<class T, class U>
inline constexpr bool same_v = false;

template<class T>
inline constexpr bool same_v<T, T> = true;
```

primary template returns `false` by default. partial specialization uses the same `T` in two locations, requiring two argument identical.

```cpp
// same_v<int, int>       是 true
// same_v<int, double>    是 false
// same_v<int, const int> 是 false
```

The last line reminds us that the same type is required here and does not automatically ignore `const`.



## 06 / Teaching realization interface with the standard library

The `same_v` above is a self-defined example of teaching to demonstrate a pattern relationship. `std::is_same_v` of the production code that allows direct access to the standard library and contains `<type_traits>`.

Do not write the teaching achievement into `std`namespace or replace the standard library facility for displaying the mechanism.

## After 07 / matching, compare the rules

Use primary template without partial specialization matching; only one matching, using this; many matching, who needs to be compared to specialization.

If it is not possible to select the only more specialization, this use would be misleading. The next article explains the problem by the intersection of "first is void" and "second is pointer " .

References:[C++ Standard working draft: partial specialization](https://eel.is/c++draft/temp.spec.partial)、[type traits Relationship Query](https://eel.is/c++draft/meta.rel). The example in the text is a presentation session, which was not compiled and executed.
