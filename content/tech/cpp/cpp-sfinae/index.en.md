---
title: 'C++ SFINAE: Removing Candidates and Moving to Concepts'
date: '2026-11-18T23:18:11+08:00'
draft: false
author: 微风中的快乐
description: See how substitution failure removes overload candidates and how concepts can make the requirements clearer.
tags:
- C++
- SFINAE
- Templates
- enable_if
- void_t
categories:
- Programming Languages
series:
- C++ Templates
series_no: 10
machineTranslated: true
---

When writing template, there is often a need to call a member with an `size()` object; without a member, move to another overload.

It seems to be just a matter of judgment, but testing where it is will change the fate of the entire process.

**The focus of SFINAE is to withdraw the non-applicable template candidate; it does not protect all template errors.**

C++17 is used to describe traditional writing and then to compare it with C++20. Each code block is read on a stand-alone basis.

## 01 / See Candidates Out first

SFINAE From **Substitution Failure Is Not An Error**This is usually translated as “defendation failure is not an error”. The replacement here is to replace template parameter with the actual template argument.

Let's start with an example of reading size:

```cpp
// C++17
#include <cstddef>
#include <iostream>
#include <vector>

template<class T>
auto try_size(const T& x) -> decltype(x.size()) {
    return x.size();
}

std::size_t try_size(...) {
    return 0;  // 本例的兜底约定
}

int main() {
    const std::vector<int> values{1, 2, 3};
    std::cout << try_size(values) << '\n'; // 按规则选择成员版本：3
    std::cout << try_size(42) << '\n';     // 按规则选择兜底版本：0
}
```

`values` can be deduction out of `T` and `decltype(x.size())` in return type. specialization of this function template can be used for follow-up overload selections, which outnumbers the ellipsis overload in this group.

`T` was deduction as `int` when it was transferred to the integer. The whole number does not have an `size()` member, the replacement cannot form this return type candidate and the template candidate withdraws. The remaining ellipse number overload captures the call.

This process occurred in compile time. When the program runs, the error function is not called first, and then the anomaly is handled.

This example sets the bottom result at `0` only to see the selection process; the real interface will have to consider separately whether a different result is required for "inherently empty packagings" and "not supporting this operation".



## 02/ Without a go-ahead, the whole call could still be misdirected

“No error” cannot be understood as “the compilation of which can be done in any way”.

If the omitted number overload is removed from the above example and the `try_size(42)` is called again, the template candidate is withdrawn because of a replacement failure, but ultimately no suitable candidate is available, and the call will fail.

So let's make a distinction between two levels:

- Could the template candidate fail to form a candidate and allow it to withdraw?
- After the candidate withdraws, is there an appropriate choice for the entire call?

The first level is answered positively and does not guarantee that the second level will pass.

These rules belong to the context of template argument deduction and substitution; `std::enable_if_t<false, int>` written anywhere cannot be considered a declaration that will automatically disappear.[Draft standard: template argument deduction](https://eel.is/c++draft/temp.deduct.general)

## 03 / Critical boundary: Test in function body, changed

Move detection from return type to function body:

```cpp
template<class T>
void inspect(const T& x) {
    x.size();  // 检测藏进函数体
}

void inspect(...) {}

// inspect(42); // 启用这行：函数体实例化时出现硬错误
```

For this call, the function template parameter type can be formed properly. When overload is selected, matching of `const int&` is better than an ellipse, so version template is selected.

Then instantiation function body was found without an entire number of `size()`. This is not the time to get the candidate out quietly; compiler does not automatically undo the selection and then go back to the overload.

SFINAE provides for a replacement. **Immediate context**. Neither the errors in function body nor the other templateinstantiation errors triggered during the replacement can be all included in this range.[Draft criteria: immediate context and additional instantiation](https://eel.is/c++draft/temp.deduct.general#8)

It also explains a practical suggestion that if a condition determines whether “this overload should exist in the candidate for this call”, it should be written to the place where the screening can take place.



## 04 / enable_if: A tool with a condition to provide a type

`std::enable_if` is not mysterious: when the condition is true, it provides the membership type `type`; when the condition becomes false, the membership type does not exist. `std::enable_if_t` is an aliasing for this type.[Draft standard: enable_if](https://eel.is/c++draft/meta.trans.other)

Put it in a replacement position and express "This template version will only participate in this selection if the conditions are met":

```cpp
// C++17
#include <type_traits>

template<class T,
         std::enable_if_t<std::is_integral_v<T>, int> = 0>
const char* category(T) {
    return "integral";
}

template<class T,
         std::enable_if_t<std::is_floating_point_v<T>, int> = 0>
const char* category(T) {
    return "floating";
}

// category(7)   ：选择 integral 版本
// category(2.5) ：选择 floating 版本
// category("x")：两个条件都不满足，没有匹配重载
```

Use conditional non-type template parameter here; do not write two template default types argument as different `enable_if` conditions, and it is assumed that two different function templates will be obtained. default template argument does not distinguish between function template signatures.[Draft standard: function template overload](https://eel.is/c++draft/temp.over.link)

Screening conditions are also not responsible for determining all priorities. If more than one candidate fulfils the conditions, it will continue to be judged according to the overload rule; “through screening” does not amount to a “necessary victory”.

## 05 / void_t: Write expression detection as type traits

In addition to filtering a function candidate, the traditional code also uses SFINAE for class templatepartial specialization detection.

The following tests have been conducted:**Can constant objects call `size()`?**.

```cpp
// C++17
#include <type_traits>
#include <utility>
#include <vector>

template<class T, class = void>
struct has_const_size : std::false_type {};

template<class T>
struct has_const_size<T,
    std::void_t<decltype(std::declval<const T&>().size())>>
    : std::true_type {};

struct MutableOnly {
    int size() { return 1; }
};

static_assert(has_const_size<std::vector<int>>::value);
static_assert(!has_const_size<int>::value);
static_assert(!has_const_size<MutableOnly>::value);
```

primary template provides the default `false` first. If the replacement results in the type required for partial specialization, `std::void_t<...>` gets `void`, corresponding to partial specialization can be matching and the result becomes `true`; otherwise primary template is used.

This is... **matching for class template partial specialization**, do not be called "class templatefunction overloading".

`std::declval<const T&>()` only helps to describe expressions in this non-attribution context, and does not really construct an object. `const` cannot be deleted by hand: only an extraordinary amount of `size()` type does not meet the requirements of this check.[Draft standard: type traits declaration](https://eel.is/c++draft/meta.type.synop)、[declval](https://eel.is/c++draft/declval)

The scope of the test also needs to be clarified: the expression is valid and does not represent its return value meeting the operational requirements, nor does it mean that every operation is safe and correct.

## 06 / C++20: Write the request directly

The members above are detected and can be expressed in an requires expression:

```cpp
// C++20：与前面的例子分开使用
#include <cstddef>
#include <vector>

template<class T>
concept HasConstSize = requires(const T& x) {
    x.size();
};

template<HasConstSize T>
auto try_size(const T& x) {
    return x.size();
}

std::size_t try_size(...) {
    return 0;
}

static_assert(HasConstSize<std::vector<int>>);
static_assert(!HasConstSize<int>);
```

Intention to become direct: template parameter of this function needs to be satisfied `HasConstSize`. For associated template argument, the requirement that the member ' s visit in the expression cannot be established is not subject to the corresponding constraints; the template does not become the available option for this call.

It is therefore not accurate to "detect a particular member only by relying on SFINAE, which cannot be covered by Concepts. " Members function calls, nesting types, expressions return type, etc., with the required writing.[Draft standard: requires expression](https://eel.is/c++draft/expr.prim.req)

This example requires only `x.size()` to be legal and does not bind it to return to the type. If the interface requires return value to be converted to `std::size_t`, it can be replaced with a composite requirement and add `<concepts>`:

```cpp
#include <concepts>
#include <cstddef>

template<class T>
concept SizeLike = requires(const T& x) {
    { x.size() } -> std::convertible_to<std::size_t>;
};
```

## 07 / Concepts is practical, but don't make it an almighty double.

Dissatisfaction and conventional failure are different language mechanisms. They often achieve the result of screening candidates, but cannot be considered to automatically align the overload priority with all instantiation details.

For example, there are also rules governing the relationship between restraints; the concept of renaming, rewrites a seemingly identical Boolean expression everywhere, and does not allow mechanical interchange in all overload scenarios.[Draft criteria: binding](https://eel.is/c++draft/temp.constr)

And don't promise to "use Concepts, make it faster." Clear intentions, easier organization interfaces and diagnostics are practical reasons for choosing modern writing; building performance still needs to be measured in concrete realization and projects.

requires is not a wrong silencer. The context of its application, the requirements themselves, and the additional instantiation generated by the inspection, still have rules.



## 08 / Maintain old code and write new interfaces, choose each

| Scene | Recommendations |
| --- | --- |
| Maintain C++17 or earlier library | Understanding existing substitution, testing usage and compatibility requirements |
| There is already a large number of enable_if/ void_t interfaces | Confirm the original act before deciding whether to move. |
| C++20 for new interfaces | Priority for Concepts and requires requests |
| Require type traits for other meta-programme consumption | Keep the appropriate type traits interface, and use the concept results to achieve it |
| overload error encountered | Analyse specific candidates, constraints and instantiation chains, not just syntax |

The reason for retaining old writing is usually the language version, interface compatible with existing engineering structures; it need not be described as “Concepts is not born to express membership detection or complexity overload”.

When checking, follow this chain:

**Where to detect whether failure is an immediate substitution failure * which candidate exits * who remains to be chosen.**

To understand how candidates get in and out, SFINAE is no longer a short word that requires death.

---

Reference: This paper is expanded on the basis of the user ' s original text, using the relevant C++17/C++20 rule; the standard working drafts cited may contain additional elements for updating the standard. The code has been subjected to static transmission and document reconciliation and has not been compiled for implementation in this task.
