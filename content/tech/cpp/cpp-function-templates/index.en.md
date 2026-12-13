---
title: 'C++ Function Templates: From Type Deduction to Parameter Packs'
date: '2026-10-01T23:30:44+08:00'
draft: false
author: 微风中的快乐
description: Follow deduction, forwarding references, default arguments and parameter packs through small examples.
tags:
- C++
- Function Templates
- Generic Programming
- C++20
categories:
- Programming Languages
series:
- C++ Templates
series_no: 1
machineTranslated: true
---

The same paragraph is logical. Can it be used simultaneously for `int`, `double` and `std::string`?

The answer given by function template is:**Describe the common logic and then let compiler generate the corresponding function specialization by type.**

This note follows a course of study:

> Definitions template  →  type deduction  →  forwarding reference  —  Default argument  —  Non-Typesic Shapes  overload  →  parameter pack .

Examples overwrite C++11, C++14, C++17 and C++20. The complete program in the text can be run using C++20 compiles in a uniform manner.

---

## 01 / function template: One logic, multiple types

function template can be seen as a blueprint for creating a function. `template<typename T>` states a type of narration, and function body uses this undetermined type description operation.

```cpp
#include <iostream>

template<typename T>
T max_value(T a, T b) {
    return (a > b) ? a : b;
}

int main() {
    std::cout << max_value(1, 2) << '\n';
    std::cout << max_value(1.2, 3.4) << '\n';
}
```

Output is:

```text
2
3.4
```

`typename` here can also be written as `class`, which is the same meaning for this type of cross-reference.

When entering two integers,`T` By deduction for `int`;inputtwo `double` I don't know.`T` By deduction for `double`. Different template argument corresponds to different function specializations, and repeating the same specialization does not create a new version because of an extra call.



*A template blueprint for several specific types of function specialization. The accompanying graph is a conceptual illustration. *

**The type also has conditions of use.** This example requires that `a > b` be used for condition judgements, and that the parameters pass and the return value construction be legal. template does not mean that any type can be used.

If C++Insights is used to view the conversion results, template instantiation can be seen in a more visual way. It shows the compiler understanding of the code view. **Not a source file after preprocessor expands template**.

## 02 / type deduction: Why does the hybrid type fail?

Observe two calls below:

```cpp
max_value(1, 2);      // T = int
// max_value(1, 1.2); // 推导失败
```

The second call needs to be made from two parameters deduction Same one. `T`: The first parameter corresponds to `int`, the second parameter corresponds `double`As a result, there was conflict.

> For the `T, T` here, templatededuction will not automatically convert `int` to `double` and then determine the type of `T`.

I can tell you clearly. compiler Type of wish:

```cpp
max_value<double>(1, 1.2);
max_value(static_cast<double>(1), 1.2);
```

The first `T = double` is first specified and then converted to argument according to the ordinary parameters transfer rule; the second is to merge two arguments into `double` and then to deduction.

Strings also need to be noticed type:

```cpp
#include <string>

std::string a = "alpha";
// max_value(a, "beta"); // std::string 与字符串字面量的推导不一致

max_value(a, std::string{"beta"});
max_value<std::string>(a, "beta");
```

Also, passing two strings directly to the template received by value, and array usually degrades to pointer; comparing pointer does not allow the desired string dictionary order to be compared. When comparing text, give priority to the use of a string type such as `std::string`.

## 03 / forwarding reference: Keep parameters in their original value categories

In this function template below, `T` is called by deduction, `T&&`**forwarding reference**Also known as the "Master reference".

```cpp
template<typename T>
void f(T&& value) {
    // ...
}
```

If there is an `int x = 10;`, the deduction result is as follows:

| Call | T out of deduction | Final Participant Type |
| --- | --- | --- |
| `f(x)` | `int&` | `int&` |
| `f(10)` | `int` | `int&&` |

Of which, at `T = int&`, `T&&` will pass through reference folding and get `int&`.

The four combinations of reference folding can be recorded as a small table:

| Group | Result |
| --- | --- |
| `U&` and `&` | `U&` |
| `U&` and `&&` | `U&` |
| `U&&` and `&` | `U&` |
| `U&&` and `&&` | `U&&` |

**Only when rvalue reference is on both sides is the folding result rvalue reference.** These combinations are created through template replacement or type aliases and cannot be written directly in a statement "reference of reference".

Special attention is needed: `const T&&` is not the forwarding reference here, either `int&&` has been identified.

### Why do you need an std::forward?

The parameter, even if declared as `T&&`, uses its name directly in function body, and the expression is left value.

So `std::forward<T>` is required for transmission:

```cpp
#include <iostream>
#include <utility>

void consume(int&) {
    std::cout << "lvalue\n";
}

void consume(int&&) {
    std::cout << "rvalue\n";
}

template<typename T>
void relay(T&& value) {
    consume(std::forward<T>(value));
}

int main() {
    int x = 10;
    relay(x);
    relay(10);
}
```

Output is:

```text
lvalue
rvalue
```



* When transmitting, the left value remains the left value and the right value the right value. *

The `std::forward<T>` conversion result is based on the `T` decision and can be understood by `static_cast<T&&>(value)`. It's not going to remove `const` unconditionally, it's not turning all parameters right.

## 04 / default template argument and return type

default template argument provides a default selection for the type of deduction that cannot be selected from function parameter:

```cpp
template<typename T = int>
T zero() {
    return T{};
}

// 在函数体内调用：
zero();          // T = int
zero<double>();  // T = double
```

To distinguish between two locations: `template<typename T = int>` is set**template argument Default**;`int n = 100` set in function cross is**Default argument for function call**.

`std::vector` in the standard library also uses default template argument, such as the default distributor type. `std::string` is an `std::basic_string<char>` alias, not an template that needs to be written as `std::string<T>`.

### From Post return type to Shortcut function template

C++11 can be used after return type. The following writing returns as a value and limits reference and top cv of the condition expression type to remove:

```cpp
#include <type_traits>

template<typename T1, typename T2>
auto max_mixed(const T1& a, const T2& b)
    -> typename std::decay<decltype(a > b ? a : b)>::type {
    return (a > b) ? a : b;
}
```

C++14 has already supported the `auto`return type of the Jean function according to function body deduction:

```cpp
template<typename T1, typename T2>
auto max_mixed(const T1& a, const T2& b) {
    return (a > b) ? a : b;
}
```

C++20 allows the use of `auto` in normal function-forming position to form short function template:

```cpp
auto max_mixed(const auto& a, const auto& b) {
    return (a > b) ? a : b;
}
```

Two `auto`s correspond to separate types and can therefore receive different types. Comparability and how the condition expression produces the result remains subject to specific types of rules.

If return type is written as `decltype(auto)`, deduction may retain reference. For this comparison function, if reference points to temporary argument, it may be suspended after the call. **Retaining reference is not the default better option. return type must be considered together with the object lifetime.**

## 05 / non-type template parameter: Write value to template

template parameter may be a value in addition to the type. These parameters are commonly referred to as non-type template parameter, acronym NTTP.

```cpp
#include <cstddef>
#include <iostream>

template<std::size_t N = 100>
void print_size() {
    std::cout << "Size is: " << N << '\n';
}

int main() {
    print_size();
    print_size<66>();
}
```

Output is:

```text
Size is: 100
Size is: 66
```

The `N` here is determined at templateinstantiation and not at function parameter when running.

`std::array<T, N>` is a common application: `T` for the type of element and `N` for the number of fixed elements. `std::array<int, 3>` and `std::array<int, 5>` are different types.

### C++20 expands the available type

non-type template parameter may use integer, emulation, pointer and reference types that conform to the rules. C++20 has also added support such as the floating point type and the type of class that meets the structural type requirement.

“Structure type” has specific limitations: for example, the type of literal mass class available whose base and non-static data members must be public, not be `mutable` and the type should also satisfy the request. Not all categories of objects can be used as template argument.

template argument for pointer and reference also has rules such as not being able to direct reference strings in literal volume, temporary objects, etc. It is not possible to simply summarize "reference must bind compile time constants" or "cannot point to an incomplete type".

### An compile time calculation example

```cpp
template<int N>
struct factorial {
    static_assert(N >= 0);
    static constexpr int value =
        N * factorial<N - 1>::value;
};

template<>
struct factorial<0> {
    static constexpr int value = 1;
};

static_assert(factorial<5>::value == 120);
```

This example ends with template specialization, then calculates the result in a constant expression. Because the result type is `int`, only small values are used here, and not for any large factor.

The result of the `constexpr` function can also be used as template argument when the rule is satisfied; this is not the ability to appear until C++20.

## 06 / Normal function with function template can overload

The normal function with the same name and function template can exist simultaneously:

```cpp
template<typename T>
T max_value(T a, T b) {
    return (a > b) ? a : b;
}

int max_value(int a, int b) {
    return (a > b) ? a : b;
}

// 在函数体内调用：
max_value(1, 2);       // 选择普通函数
max_value(1.2, 3.4);   // 选择函数模板
max_value<int>(1, 2);  // 显式使用函数模板
```

The order of understanding is to compare the rules such as argument conversion to see if candidates are available. In this example, two candidates for matching called in integer are equally good; `double` calls template matching are better than the normal functions that need to be converted to `int`.

> It is not accurate to either " Always prefer ordinary functions" or "not define normal functions with the same name". More complex overload will also involve template bias and constraint.

## 07 / variable parameters template and fold expression

`typename... Args` states that a type-formed cross-pack; `args` in a function cross-reference forms a function wrap.

They allow an template to receive different quantities and different types of argument. fold expression of C++17 further simplifies the case-by-case treatment.

### Example I: Summarize multiple values

This C++20 example below requires at least one parameter and limits input to the arithmetic type:

```cpp
#include <iostream>
#include <type_traits>

template<typename... Args>
requires (sizeof...(Args) > 0) &&
         (std::is_arithmetic_v<Args> && ...)
auto sum(const Args&... args) {
    using R = std::common_type_t<Args...>;
    return (static_cast<R>(args) + ...);
}

int main() {
    std::cout << sum(1, 2, 3.5, 4, 5) << '\n';
}
```

Output is `15.5`. `std::common_type_t` provides a common type for these value types, here is `double`.

This type of tool does not guarantee that any input can be added or that value conversion will always be accurate; the example first clarifies the scope of use.

`(args + ...)` is a dollar right fold, and `(... + args)` is a dollar left fold. Collapse direction determines the grouping of brackets; where the operator has a side effect, the order of execution is also determined by reference to the value-seeking rule for the operator.

### Example two: print multiple parameters in turn

```cpp
#include <iostream>

template<typename... Args>
void print(const Args&... args) {
    const char* separator = "";
    ((std::cout << separator << args,
      separator = " "), ...);
    std::cout << '\n';
}

int main() {
    print("Hello", 42, 3.14);
}
```

Output is `Hello 42 3.14`, and there is no excess space. This is where a comma operator folds and performs each in turn; `print()` can also be created, with output breaks only.

### Example 3: Access to array by running-time index

```cpp
#include <cstddef>
#include <iostream>

template<typename T, std::size_t N,
         typename... Indices>
void print_elements(const T (&array)[N],
                    Indices... indices) {
    ((std::cout << array[indices] << ' '), ...);
    std::cout << '\n';
}

int main() {
    int values[] = {1, 2, 3, 4, 5};
    print_elements(values, 0, 2, 4);
}
```

The output element is `1 3 5`. `N` is non-type template parameter; but `Indices...` is**Type-compatible**`indices...` is a function argument, and its index value is not template argument.

Cross-border checks are not carried out and the caller must ensure that the index is valid. template does not automatically make array subscripts safe.

### Example 4: Place the value itself in the template parameter package

```cpp
#include <cstddef>
#include <iostream>

template<std::size_t... Ns>
void print_numbers() {
    ((std::cout << Ns << ' '), ...);
    std::cout << '\n';
}

int main() {
    print_numbers<1, 2, 3, 4, 5>();
}
```

The `Ns...` here is the non-type template parameter package. Value is determined when compiled, but the `std::cout` output still occurs when running.

Only a few operators have a default result for a unary fold over an empty pack. For `&&` it is `true`, for `||` it is `false`, and the comma operator does nothing. For sums using `+`, require a nonempty pack or provide an initial value.

## And finally, remember these six things.

1. **template Describes common logic.** The availability of a specific type depends on the operation actually performed by template.
2. **deduction has its own rules.** Mixed types do not automatically align to the type you want.
3. **forwarding reference needs to be read in conjunction with deduction and reference folding.** Named parameter is left value. Use `std::forward` for forwarding.
4. **return value is considered together with lifetime.** When `decltype(auto)` retains reference, be mindful of the risk of suspension.
5. **Type and value packages are separated.** template argument determines at the time of compilation that it does not represent that all work in function body is performed at the time it is compiled.
6. **fold expression is available from C++17.** It replaces the parameter pack rollout, which does not remove the conditions for the operation itself.

When learning function template, you do not have to remember all grammar at once. Let's start with three questions:**What's the deduction parameter? What operations does function body require? When did the results occur and in what type?**

---

### Read further

- [C++ Draft Standard: template argument deduction in function call](https://eel.is/c++draft/temp.deduct.call)
- [C++ Draft Standard: Collapse reference with reference](https://eel.is/c++draft/dcl.ref)
- [C++ Draft Standard: std::forward](https://eel.is/c++draft/forward)
- [C++ Draft Standard: template parameter](https://eel.is/c++draft/temp.param)
- [C++ Draft Standard: fold expression](https://eel.is/c++draft/expr.prim.fold)
- [Clang: Language characteristics support for each C++ version](https://clang.llvm.org/cxx_status.html)
- [C++ Insights: Observation compiler Enlightened Code](https://cppinsights.io/)

* This paper is a map produced by AI to support understanding; language rules are based on Example and standard descriptions. *
