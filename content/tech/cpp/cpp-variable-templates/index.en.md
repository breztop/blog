---
title: 'C++ Variable Templates: Mapping Types to Values'
date: '2026-10-13T21:51:19+08:00'
draft: false
author: 微风中的快乐
description: A variable template gives each set of template arguments its own value. Type traits are a useful place to start.
tags:
- C++
- Variable Templates
- Type Traits
- constexpr
categories:
- Programming Languages
series:
- C++ Templates
series_no: 3
machineTranslated: true
---

function template describes a set of functions, class template describes a group of types. If I wish. **A definition for variables under different types or numerical parameters**, you can use variable template.

The most common example is the provision of constants or types of results by type. The `std::is_same_v<T, U>` you often see is an application for variable template.

> We’ll cover the basic definition, constexpr and inline, specialization, default arguments, parameter packs, static members and standard library examples.

variable template is available starting with C++14; C++17 is needed for example with `inline` in the text or `_v` in the standard library, and C++20 is required for example `std::numbers`.

---

## 01 / One definition, relevant values for a group of types

```cpp
template<typename T>
constexpr T pi =
    static_cast<T>(3.14159265358979323846L);

constexpr double pi_double = pi<double>;
constexpr float pi_float = pi<float>;
```

`pi` is variable template; `pi<double>` and `pi<float>` are different from variable templatespecialization with the respective type and initialization values.



* Type parameters are specified in specialization; different types of expression capabilities are also different. *

This writing does not guarantee that all `T` is appropriate for the circle rate. For example, `pi<int>` conversions will throw away decimal parts and get `3`. When designing variable template, it is still necessary to specify which types are allowed.

### variable template not necessarily compile time constant

```cpp
#include <cstddef>

template<typename T>
inline std::size_t count = 0;

// 在函数体内使用：
++count<int>;
++count<double>;
```

Here each type has its own adjustable values. variable template is responsible for mapping parameters to variables, and `constexpr` limits the use of initialization and constant expressions further.

Therefore, "variable template" is not the same concept as "compile time constant".

## What do you want to do with 02/ constexpr, const and inline?

```cpp
#include <limits>
#include <type_traits>

template<typename T>
inline constexpr T max_value =
    std::numeric_limits<T>::max();

static_assert(std::is_same_v<
    decltype(max_value<int>), const int>);
```

In this example:

- `template` Defines the variable family with the parameterisation.
- `constexpr` requires that the constant initialization rule be met and that the object have an `const` attribute.
- `inline` is an internal C++17 variable mechanism to support multiple definitions of rule-compliant trans-translation modules.

So `decltype(max_value<int>)` is `const int`, not `int`.

### Why is inline constexpr common when writing in header file?

C++17, the internal variables of namespacescope can be placed in header file and contained in multiple translation modules. The address of the same internal variable entity is shared when the rules such as consistency of definitions are met.

`inline` is not "requires compiler to expand the variable" here, nor is it simply understood as "more quickly". It deals primarily with the semantics of definitions and links.

`constexpr` is not the same as `inline`. The `constexpr` variable for namespace scope cannot be considered automatically to have internal variable synonyms.

## 03 / Different template argument, corresponding to different specialization

variable template Not only can receive types, but also values:

```cpp
#include <cstddef>

template<std::size_t N>
inline constexpr std::size_t fixed_value = N;

static_assert(fixed_value<10> == 10);
static_assert(fixed_value<20> == 20);
static_assert(
    &fixed_value<10> != &fixed_value<20>);
```

Here. `<10>` and `<20>` Select Different Variables specialization . The same specialization has been used several times and does not become another variable because of more use.

When the code requires the address of these objects, the address must meet language requirements for different objects; if only constant values are required, compiler may also use the constant result directly. **It cannot be asserted on this basis that each instantiation retains a visible symbol and an independent memory occupancy in the final process.**

`inline` shares the same specialization entity in a different translation module and does not synthesize different template argument specialization variables.

## 04 / Default argument: variable template also has to write sharp brackets

```cpp
#include <cstddef>

template<typename T = int>
inline constexpr T default_value = T{};

constexpr int zero = default_value<>;
constexpr double decimal_zero =
    default_value<double>;

template<std::size_t N = 66>
inline constexpr std::size_t size_value = N;

constexpr auto ten = size_value<10>;
constexpr auto sixty_six = size_value<>;
```

`default_value<>` explicitly uses template default argument, so it is equal to `default_value<int>`.

variable template here cannot be used directly as a defined variable. Even if all template parameter have default values, the corresponding template argument list is required for use.

Type by type determines the type of object, non-type by type; they can all be defaulted argument But it means something different.

## 05 / parameter pack: Make a group of values into constant objects

```cpp
#include <array>
#include <cstddef>
#include <type_traits>

template<std::size_t... Values>
inline constexpr
std::array<std::size_t, sizeof...(Values)>
    value_array = {Values...};

static_assert(value_array<1, 2, 3>.size() == 3);
static_assert(value_array<1, 2, 3>[1] == 2);

static_assert(std::is_same_v<
    decltype(value_array<1, 2, 3>),
    const std::array<std::size_t, 3>>);
```

`Values...` is the non-type template parameter package and `sizeof...(Values)` gives its length. When the package is expanded, these values become initial content for `std::array`.

This combination has several confusing versions of the request:

| Feature | Started Supported Version |
| --- | --- |
| Variable Parameter template | C++11 |
| variable template | C++14 |
| Inner Variables, Standard Library `_v` Favourable | C++17 |

When they are combined, the language criteria need to be selected in accordance with the best version requirements actually used.

## Static data in 06 / Class member template

variable template may also appear as static data of class member template:

```cpp
#include <limits>

struct Configuration {
    static constexpr int timeout = 30;

    template<typename T>
    static constexpr T epsilon =
        std::numeric_limits<T>::epsilon();
};

constexpr double epsilon_double =
    Configuration::epsilon<double>;

constexpr float epsilon_float =
    Configuration::epsilon<float>;
```

`Configuration` is a general category, while `epsilon` is static member template. Access can be obtained through class name and template argument. No object needs to be created first.

### C++17 hidden inline

C++17, a static data member declared `constexpr` has an `inline` synonym. As a result, this category of members could normally complete the definition within the category.

However, “C++17 All former static members must be defined extraterrestrially” is too general: the earlier criteria have already allowed certain `const` integer members or `constexpr` static members to write in the class initializers; the corresponding extraterrestrial definitions may be required in cases such as ODR use.

Another example of a common intra-altitude variable is:

```cpp
struct Settings {
    inline static int retry_count = 3;
};
```

It can be modified and does not require initial expressions to be compile time constants. Again: `inline` and `constexpr` solve different problems.

## _v of 07 / Standard library: read type traits to a value

```cpp
#include <type_traits>

static_assert(std::is_same_v<int, int>);
static_assert(!std::is_same_v<int, double>);
static_assert(std::is_integral_v<unsigned>);
static_assert(std::is_pointer_v<int*>);
```



* type traits refers to the type of question as the available boolean value. *

C++17 `_v` ease of writing makes these judgements simpler. Take `std::is_same` as an example:

```cpp
std::is_same<int, double>::value;
std::is_same_v<int, double>;
```

Both give the same judgement. You can take it. `_v` The design is understood to be right. type traits  class template in `::value`  variable template Covered.

In addition, `std::is_same_v<const int, int>` is `false`. To ignore some of the modifiers, it is necessary first to identify whether you want to compare the original type or the converted type.

### Mathematical constant for C++20

```cpp
#include <numbers>

constexpr double circle_pi =
    std::numbers::pi_v<double>;
constexpr float small_pi =
    std::numbers::pi_v<float>;
```

`std::numbers::pi_v<T>` provides a round rate constant for the supported float point type. Unlike the simple custom example at the beginning, it cannot be considered as an template that can be passed on to integer types at random.

This type of variable template is well suited to select generic codes for constants by type.

## And finally, remember these five things.

1. **variable template is available from C++14.** It describes a set of parameters.
2. **Not all variable template is constant.** The variable can also be modified or template.
3. **constexpr and inline are understood separately.** One relates to common semantics and one to definitions and links.
4. **argument corresponds to different specialization.** Optimized program layouts cannot be extrapolated solely on the basis of template syntax.
5. **_v is a good entry to know this feature.** From type traits, re-designs your type-related values.

When reading variable template, you can first ask:**What's template argument? What are the types of variables? Can it be modified? Do you want to use the constant expression?**

---

### Read further

- [C++ Draft Standard: template and variable template](https://eel.is/c++draft/temp.pre)
- [C++ Draft Standard: instantiation for template](https://eel.is/c++draft/temp.inst)
- [C++ Draft criteria: static data members](https://eel.is/c++draft/class.static.data)
- [C++ Draft Standard: type traits](https://eel.is/c++draft/type.traits)
- [C++ Draft Standard: Mathematical Constant](https://eel.is/c++draft/numbers)
- [Clang: Language characteristics support for each C++ version](https://clang.llvm.org/cxx_status.html)

* The present paper is based on AI and is used to support understanding; the language rules are based on the standard description. *
