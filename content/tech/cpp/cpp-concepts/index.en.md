---
title: 'C++20 Constraints and Concepts: Stating Requirements Up Front'
date: '2026-11-21T21:34:00+08:00'
draft: false
author: 微风中的快乐
description: Express requirements with concepts and requires clauses, then see how they affect overload selection.
tags:
- C++
- C++20
- Concepts
- requires
- Templates
categories:
- Programming Languages
series:
- C++ Templates
series_no: 11
machineTranslated: true
---

Make a sum for two integer numbers. Write an template:

```cpp
template<class T>
auto add(T a, T b) {
    return a + b;
}
```

Enter `2` and `3`, the code is well understood. In two `std::string`, plus sign means a combination, which makes sense.

But if you enter two undefined add-ons, the `a + b` in function body cannot be created.

template parameter writes `class T`, but the function has a specific requirement for `T`:**Two such objects must be able to add up.** Concepts for C++20 so that such requests can be written directly at the template entrance.

The following example uses C++20. The code is progressively supplemented by subsections, and the concept of the same name follows the previous definition.

## I'm asking for a name.

First, write the word "plus" into a concept called `Addable`:

```cpp
#include <string>

template<class T>
concept Addable = requires(T a, T b) {
    a + b;
};

struct Tag {};

static_assert(Addable<int>);
static_assert(Addable<std::string>);
static_assert(!Addable<Tag>);
```

`concept` followed by the name of the concept. The `requires` expression on the right is responsible for checking the request. Here you can check whether the `a + b` expression can be legal.

`int` supports integer additions, `std::string` supports stringing, so all requirements are met. Empty type `Tag` does not define additions and does not meet this requirement.

`static_assert` is the compile time assertion, which is used to write these judgements directly into the code.

`a` and `b` in `requires(T a, T b)` are the names for the check. There is no real creation of two objects here, nor is there an addition when running. This writing does not require `T` to be constructed by default.



`Addable` The name also has a boundary: only expression is required to be legal at present, there is no provision for the type of result added, let alone a guarantee that the addition meets the exchange law.

## Put the concept into the function entry

With the above definition, the function can be changed to:

```cpp
template<Addable T>
auto add(T a, T b) {
    return a + b;
}

auto total = add(2, 3);  // 5
auto text = add(std::string{"Hello, "},
                std::string{"Concepts"});

// add(Tag{}, Tag{});  // Tag 不满足约束
```

`template<Addable T>` means: `T` to satisfy `Addable`.

When selecting this function template, compiler will consider whether the constraint is satisfied. Enter `Tag`, this template cannot be a valid candidate; if there is no other suitable overload, the entire call will still be misreported.

In this way, the interface statement has informed users of what they need. Error hints also have an opportunity to explain why from "not satisfied with Addable", the layout of the specific hints is dependent on compiler.

The constraint covers what you wrote. function body If there are other operations that have not been checked, then errors may follow.

## Two requires, different things.

The same request may be made in the `requires` sub-section after template parameter:

```cpp
template<class T>
    requires Addable<T>
auto add_with_clause(T a, T b) {
    return a + b;
}
```

This function and `add` above require `T` to meet `Addable`. Here you can use different function names to read the two ways together.

It is confusing that `requires` has appeared in the previous conceptual definition.

`requires(T a, T b) { a + b; }`. Yes. **requires Expression**, it describes a set of checks and results are `true` or `false`. `requires Addable<T>`. Yes. **requires Subsection**, it attaches conditions to this template declaration.

One is responsible for the description of the inspection and the other for the use of the conditions in the statement. It's easier to read a function that is bound by it.

## You can call. You can also ask for a suitable result.

Checking only `a + b` is legal does not indicate what type of result must be. For example, when the integer is added to the string, the results are different.

Reads the object in large hours, and you can care about two things at the same time: whether the object can call `size()` and return value can be converted to `std::size_t`.

```cpp
#include <concepts>
#include <cstddef>
#include <vector>

template<class T>
concept Sized = requires(const T& x) {
    { x.size() }
        -> std::convertible_to<std::size_t>;
};

static_assert(Sized<std::vector<int>>);
static_assert(!Sized<int>);
```

`{ x.size() } -> ...` is a complex requirement: to check whether the expression is viable and then to check whether its results satisfy the concept behind the arrow.

The `x` here is `const T&`, so the object is required to call `size()` in read-only status. This detail relates directly to what objects the function can receive.

`std::convertible_to` expresses the conversion requirements and does not require return type to happen to be `std::size_t`. If the interface needs to be identical in type, `std::same_as<std::size_t>` can be used; such requirements will be more stringent and return to reference will also affect judgement.

## Check membership type, write typename

Sometimes the interface type is required to provide an internal type name, such as the `value_type` common for containers.

```cpp
#include <vector>

template<class T>
concept HasValueType = requires {
    typename T::value_type;
};

static_assert(HasValueType<std::vector<int>>);
static_assert(!HasValueType<int>);
```

`typename T::value_type;` is a type requirement, checking if the name can indicate a type. `typename` here tells compiler, we're looking for a type name.

If this type of member is also required to be an integer number, a condition could continue to be added:

```cpp
#include <concepts>

template<class T>
concept IntegralContainer = requires {
    typename T::value_type;
    requires std::integral<typename T::value_type>;
};

static_assert(IntegralContainer<std::vector<int>>);
static_assert(!IntegralContainer<std::vector<double>>);
```

Internal `requires condition;` is called the nesting requirement, and it requires this condition to be true.

This cannot be written directly as `std::integral<typename T::value_type>;` instead of it. The latter merely check whether the expression is legal; even if the concept value is `false`, the expression itself may still be legal.

## Let's see what the Standard Library has already provided.

Common requirements can directly use the standard concept in `<concepts>`:

| Concept | Main purpose |
| --- | --- |
| `std::integral<T>` | Check integer type with `bool` and character type |
| `std::floating_point<T>` | Check Float Type |
| `std::same_as<T, U>` | Requires the same two types |
| `std::convertible_to<From, To>` | Conversion requirements between expression types |
| `std::derived_from<D, B>` | Expression of open, non-prejudicing inheritance and acceptance of the same type |

For example, a calculation interface receives only integer or floating point types and combines two requirements:

```cpp
#include <concepts>

template<class T>
concept Arithmetic =
    std::integral<T> || std::floating_point<T>;

template<Arithmetic T>
T square(T value) {
    return value * value;
}
```

Here `||` means either requirement is enough. Use `&&` when both must hold.

This example follows the integer classification of the standard library, so `bool` is accepted. If the operation is only concerned with a certain category of values, the requirements should continue to be tightened to the actual use of the interface.

When naming the concept, try to describe the operation or use it should have: `HasValueType` cares about the type of member, `Sized` about reading size. The name and check contents are right to enable the caller to understand the interface from the function statement.

Concepts can check types and expressions, or they can express semantic protocols to be followed by the interface; the calculation of whether the result is in the business sense still depends on the fulfilment and validation of the assurance.

References:[Conceptual definitions](https://eel.is/c++draft/temp.concept)、[requires Expression](https://eel.is/c++draft/expr.prim.req)、[Declarations with binding effect](https://eel.is/c++draft/temp.constr.decl)、[Standard bank concept](https://eel.is/c++draft/concepts.lang).
