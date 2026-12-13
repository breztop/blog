---
title: 'C++ Class Templates: Deduction and Template Parameters'
date: '2026-10-11T23:08:47+08:00'
draft: false
author: 微风中的快乐
description: Use small examples to see how class template arguments are specified or deduced.
tags:
- C++
- Class Templates
- CTAD
- Generic Programming
categories:
- Programming Languages
series:
- C++ Templates
series_no: 2
machineTranslated: true
---

function template lets the same logic apply to different types. class template extends this idea. **Interfaces to data structures and objects**.

An `Box<int>` saves an integer, and an `Box<double>` saves a floating number. They come from the same template, but they're different types.

> This section ' s course: definitions class template  →  argument  deduction  →  deduction Guidance Default argument  Numerical form  template As Parameters  member template .

The following example is dominated by C++17; the automatic argumentdeduction for the polymer class will be marked separately as C++20.

---

## 01 / class template: Description of structure first, type determined

```cpp
#include <iostream>
#include <utility>

template<typename T>
class Box {
public:
    explicit Box(T value)
        : value_(std::move(value)) {}

    const T& get() const {
        return value_;
    }

private:
    T value_;
};

int main() {
    Box<int> number{42};
    Box<double> decimal{3.14};
    std::cout << number.get() << '\n';
    std::cout << decimal.get() << '\n';
}
```

`T` is the type of constructor and data members share this type. After template argument is provided, `Box<int>` and `Box<double>` form a specific category specialization.

The `template<typename T>` here can also be written as `template<class T>`. **The two types of cross-references do not distinguish between “any type” and “only categories”.**

However, template does not guarantee that all types can be instantiation. This example requires receiving and saving `T` by value; if `Box<void>` is tried, the data member `void value_` is invalid.

## 02 / CTAD: let compiler based on initial deduction

C++17 Introduction of class template argument deduction, short **CTAD**. For `Box` in the previous section, this can create objects:

```cpp
Box number{42};     // Box<int>
Box decimal{3.14};  // Box<double>
```

compiler will form an deduction candidate from constructor and then determine template argument based on initialization of argument. The constructor here is `T`, so the integer and float argument are deduction out of `int` and `double` respectively.



* A universal packaging with a specific type based on input values. Maps are used for conceptual illustrations. *

### Do not confuse C++17 with C++20 polymers deduction

No visible constructor if only data members:

```cpp
template<typename T>
struct AggregateBox {
    T value;
};

AggregateBox box{42}; // C++20：聚合 CTAD
```

The automatic deduction for this polymer class belongs to C++20. To use the same initialization method in C++17, you can provide deduction guidance:

```cpp
template<typename T>
AggregateBox(T) -> AggregateBox<T>;
```

> CTAD is not "see class name and you can omit template argument at all locations." It relies on allowing the context of deduction and the available deduction candidate.

## 03 / deduction Guidance: Clearly what type of wish is

deduction Guidance to compiler:**Select which class template specialization should be selected when some initial argument is encountered.**

```cpp
#include <cstddef>
#include <string>
#include <utility>

template<typename T>
struct Test {
    explicit Test(T input)
        : value(std::move(input)) {}

    T value;
};

Test(int) -> Test<std::size_t>;
Test(const char*) -> Test<std::string>;

int main() {
    Test count{1};      // Test<std::size_t>
    Test text{"hello"}; // Test<std::string>
}
```

Attention, non-templatededuction Guidance Front `Test(int) -> ...`**No `template<>`**. It is not template visible specialization, nor is it function body.

The type out of deduction must also be acceptable to the original argument. `text` above ultimately calls constructor of `Test<std::string>` to construct an `std::string` by string.

The `int` to `std::size_t` guide is only a demonstration type selection; if argument is likely to be negative, confirmation is required that the unsigned conversion is in actual semantics.

### At the same time deduction type and number

```cpp
#include <cstddef>

template<typename T, std::size_t N>
struct Values {
    T data[N];
};

template<typename T, typename... Rest>
Values(T, Rest...)
    -> Values<T, 1 + sizeof...(Rest)>;

Values values{1, 2, 3, 4, 5}; // Values<int, 5>
```

`sizeof...(Rest)` gives the remaining number of argument. This guidance uses the first argument type, with the same type of integer for example; if the mix type is used, consideration is also given to whether the remaining elements can be legally initialized `T` and whether there is a narrow transformation.

Another common error zone is to put one in. pointer Direct deduction To Unknown Length array Category of membership specialization . **The deduction guide determines only the type and does not automatically assign array, decide on the length or fill out constructor.**

## 04 / default template argument: Prepare default values for common cases

```cpp
template<typename T = int>
struct DefaultBox {
    T value{};
};

DefaultBox<> a{}; // 明确使用默认类型 int
// C++17：CTAD 使用默认类型。
DefaultBox b;
```

default template argument and CTAD are two concepts: the former provides the default type and the latter selects the specific specialization from the permitted initialization context.

In the statements of non-static data members, specific types are often still required:

```cpp
struct Holder {
    DefaultBox<> member{};

    // 静态成员的定义可以使用 CTAD。
    inline static DefaultBox shared{};

    // DefaultBox member2; // 错误
};
```

Therefore, it cannot be said in general terms that “no member of the class can use CTAD”. Non-static members are considered separately from static variables defined with them.

The standard library is also widely used in default template argument. For example, `std::vector<int>` usually uses default `std::allocator<int>`; `std::basic_string` character features and distributors also have default values.

`std::string` is an `std::basic_string<char>` alias, not another class template that needs to be written as `std::string<T>`.

## 05 / non-type template parameter: Make size part of type

```cpp
#include <array>
#include <cstddef>
#include <iostream>

template<typename T, std::size_t N = 10>
class FixedArray {
public:
    constexpr std::size_t size() const {
        return N;
    }

    T& operator[](std::size_t index) {
        return data_.at(index);
    }

    const T& operator[](
        std::size_t index) const {
        return data_.at(index);
    }

private:
    std::array<T, N> data_{};
};

int main() {
    FixedArray<int, 5> values;
    for (std::size_t i = 0;
         i < values.size(); ++i) {
        values[i] = static_cast<int>(i * i);
    }
    for (std::size_t i = 0;
         i < values.size(); ++i) {
        std::cout << values[i] << ' ';
    }
}
```

`T` means the type of element, `N` means the fixed number. `FixedArray<int, 5>` is different from `FixedArray<int, 10>`; default `10` is used to omit `N`.

Examples are `std::array::at` access elements, which are thrown out abnormally when crossing the border. The fixed size in template does not automatically cancel the subscript check.

`std::array<T, N>` and `std::bitset<N>` of the standard library are also such designs. The type and number together determine the structure of the packaging, but the data in the packaging can still be changed at the time of operation.

### Numerical numeric participation can make up parameter pack

```cpp
#include <cstddef>
#include <iostream>

template<typename T, T... Values>
struct ValueList {
    static constexpr std::size_t size() {
        return sizeof...(Values);
    }

    static void print() {
        ((std::cout << Values << ' '), ...);
        std::cout << '\n';
    }
};

// 在函数体内使用：
ValueList<int, 1, 2, 3>::print();
ValueList<char, 'a', 'b', 'c'>::print();
```

The syntax of the non-type template parameter package already exists from C++11; fold expression here needs C++17. The two cannot be grouped together into a new C++20 feature.

C++20 extends the type of non-type template parameter support, including the floating point type and the type of class that meets the structural type requirements. However, the string print can not be used as an arbitrary pointertemplate argument; participation in the class template design with a string often requires a package type that meets the rules.

## 06 / template template parameter: Pass template in itself

(a) A normal type of typographical participation receiving a type;**template template parameter Receives an template that meets the requirements for narration**.

```cpp
template<typename T>
struct MyContainer {
    T value{};
};

template<template<typename> class C>
struct Wrapper {
    C<int> container;
};

Wrapper<MyContainer> wrapper;
```

This is `MyContainer` this template, `Wrapper` and `C<int>` form a specific membership type.



* Enter the packaging template and select the element type within the adapter. *

### Match vector and list with the same interface

```cpp
#include <iostream>
#include <list>
#include <memory>
#include <vector>

template<typename T,
         template<typename, typename>
         class C = std::vector>
struct ContainerAdapter {
    C<T, std::allocator<T>> container;

    void add(const T& value) {
        container.push_back(value);
    }

    void print() const {
        for (const auto& value : container) {
            std::cout << value << ' ';
        }
        std::cout << '\n';
    }
};

// 在函数体内使用：
ContainerAdapter<int> sequence;
ContainerAdapter<int, std::list> links;
```

This interface relies on `push_back` and range and therefore applies to containers with these operations and cannot be understood as "all containers can be replaced directly". The template parameter list also requires matching.

### The factory can also receive the product template.

```cpp
#include <memory>

template<typename T>
struct Product {
    T value{};
};

template<template<typename> class P>
struct Factory {
    template<typename T>
    static std::unique_ptr<P<T>> create() {
        return std::make_unique<P<T>>();
    }
};

// 在函数体内使用：
auto product = Factory<Product>::create<int>();
```

`Factory` Selects product template, membership function `create<T>`, then selects type of product argument.

### Combine with numeric: Configure caches

```cpp
#include <cstddef>
#include <stdexcept>
#include <string>
#include <string_view>
#include <unordered_map>

template<std::size_t MaxBytes>
struct TextCache {
    std::unordered_map<int, std::string> items;

    void insert(
        int key, std::string_view text) {
        if (text.size() > MaxBytes) {
            throw std::length_error(
                "text too long");
        }
        items[key] = std::string{text};
    }
};

template<std::size_t N,
         template<std::size_t> class C>
struct CacheSystem {
    C<N> cache;
};

// 在函数体内使用：
CacheSystem<10, TextCache> system;
system.cache.insert(1, "HelloWorld");
```

This example separates the maximum text byte from the cache template. Use `std::string` to save content and avoid using the original character array that cannot be directly attributed as a map value.

If the native character buffer is used, `"HelloWorld"` requires an empty ending character, which cannot be placed in `char[10]`.

## 07 / member template and variable parameters class template

### Classes, right? template , with the member function is not template It's different.

```cpp
#include <iostream>
#include <string>

struct Printer {
    template<typename T>
    void print(const T& value) const {
        std::cout << "Value: "
                  << value << '\n';
    }

    void print(const std::string& text) const {
        std::cout << "String: "
                  << text << '\n';
    }
};

// 在函数体内使用：
Printer printer;
printer.print(42); // 模板
// 普通重载：
printer.print(std::string{"world"});
printer.print("world"); // 模板
```

`Printer` is the general category and may also have membership function template. The last caller has a literal number of strings with template directly matching; normal overload needs to be converted to `std::string` first, without automatically giving priority to the same name.

in class template Membership in the definition function template Sometimes, it's sorted. template parameter Function with Members own template parameter .

### Add multiple different types of values to tuple

```cpp
#include <iostream>
#include <tuple>
#include <type_traits>
#include <utility>

template<typename... Ts>
class TupleBox {
public:
    template<typename... Us>
    explicit TupleBox(Us&&... inputs)
        : values_(
            std::forward<Us>(inputs)...) {}

    void print() const {
        std::apply([](const auto&... items) {
            ((std::cout << items << ' '), ...);
            std::cout << '\n';
        }, values_);
    }

private:
    std::tuple<Ts...> values_;
};

template<typename... Us>
TupleBox(Us&&...)
    -> TupleBox<std::decay_t<Us>...>;

int main() {
    int first = 1;
    TupleBox box{first, "2", '3', 4.0};
    box.print();
}
```

Class `Ts...` determines the storage type, constructor `Us...` receives and forwards input. deduction guides `std::decay_t` to remove reference and so on and de-escalate array to pointer.

Here constructor `Us&&...` can be performed forwarding reference deduction. Do not write a fixed class template into `Ts&&...` and assume that it accepts all left values unconditionally.

Strings in the example are literally stored as `const char*` after `decay`. This is not because "array cannot be assigned" to trigger deduction and saving pointer does not duplicate all the contents to which it refers.

If only multiple template combinations, you can also use template template parameter packages:

```cpp
#include <tuple>

template<template<typename> class... Containers>
struct MultiContainer {
    std::tuple<Containers<int>...> containers;
};
```

If `decltype` is then used to type the `const auto&` element, the type obtained contains reference and `const`; before comparing a specific category type, the modifier is required to be removed.

## And finally, remember four differences.

1. **template is different from the type.** `Box` is template, `Box<int>` is the specific type.
2. **Default argument is different from CTAD.** One provides the default selection, one is based on context deduction.
3. **The deduction guide is different from the constructor.** Guides the type of decision, constructor remains responsible for legal initialization.
4. **The type of participation of members varies.** The type of preservation and the type of reception to be received for this call can be designed separately.

Read class template along "** template What do you receive, what kind of, how does the object start, how does a member work? **This line usually breaks the complex grammar.

---

### Read further

- [C++ Draft Standard: class template argument deduction](https://eel.is/c++draft/over.match.class.deduct)
- [C++ Draft Standard: deduction Guidance](https://eel.is/c++draft/temp.deduct.guide)
- [C++ Draft Standard: class templatespecialization Type for deduction](https://eel.is/c++draft/dcl.type.class.deduct)
- [C++ Draft Standard: template parameter](https://eel.is/c++draft/temp.param)
- [Clang: Language characteristics support for each C++ version](https://clang.llvm.org/cxx_status.html)

* The present paper is based on AI and is used to support understanding; the language rules are based on the standard description. *
