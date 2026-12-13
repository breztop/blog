---
title: 'Dependent Names in C++: typename, template and this->'
date: '2026-10-17T21:02:59+08:00'
draft: false
author: 微风中的快乐
description: Why the compiler sometimes needs a hint to interpret a name inside a template.
tags:
- C++
- Dependent Names
- typename
- Templates
- Two-Phase Lookup
categories:
- Programming Languages
series:
- C++ Templates
series_no: 4
machineTranslated: true
---

template code. Why sometimes must `typename` be filled and sometimes `.template` be needed? Why did you change `f()` to `this->f()` and find a different function?

**There are two questions to be divided into: How can I explain this? Where's the name?** The two are related, but cannot be replaced by the same tone.

This section mainly uses C++17 cases; it is described separately when it comes to the C++20 relaxation of rules.

## 01 / dependent name: Meaning Depends on template parameter

```cpp
template<class T>
void work() {
    typename T::value_type value{};
}
```

The meaning of `T::value_type` is related to `T`. Different types of members may or may not exist at all.

Not all names written in template depend on template parameter. For example, a fixed `std::size_t` does not become dependent name simply because it appears in template.

## 02 / typename: parsing by type

In the function body local variable statement above, `typename` tells compiler that the later dependency qualification name is interpreted as a type.

```cpp
struct A {
    using value_type = int;
};

struct B {
    static int value_type;
};

// work<A>()：成员名字表示类型
// work<B>()：仍有问题，typename 不会把数据变成类型
```

Keyword help resolves, but does not create a member or ensure that specific template argument meets the requirements.

Do not expand the rule to "templates must write `typename` before every double colon." There are different rules for names that are established as types, for particular grammar locations, etc. C++20 also relaxes some of the types of specific context. **It is necessary to combine location with language versions.**

## 03 / A common example: read-only packagings with iteratives

```cpp
template<class C>
void first(const C& c) {
    typename C::const_iterator it = c.begin();
    (void)it;
}
```

The function receives `const C&`, so `const_iterator` corresponds to `begin()` for return type. `C` is required to provide these two interfaces and to be compatible with the type.

Fill it up. `typename`I can't fix it. `iterator` and `const_iterator` No, no, no. matching . Local variables are usually simplified by `auto` if no explicit writing type is required.



## 04 / template: followed by the template argument list

```cpp
template<class Obj>
void invoke(Obj& obj) {
    obj.template foo<int>();
}
```

`obj` type relies on `Obj`. `template` is used to indicate that the `<int>` is the template argument list when the member is not established as template, instead of interpreting `<` as other expression syntax.

It may appear after the applicable `.`, `->` or `::`. Not all dependent member template calls require additional tags: the names that have been identified as template by search are also analysed according to the corresponding rules.

This displays typical ambiguity by using a broad object whose membership is unknown. The specific type must still be member template `foo`.

The two keywords may also appear simultaneously:

```cpp
template<class T>
void make() {
    typename T::template rebind<int>::type x{};
}
```

`template` Explains `rebind<int>`, `typename` Explains the final defined type name. They each have responsibilities.

## 05 / Non-reliance call: statement when looking at definitions first

```cpp
void g(double);

template<class T>
void call() {
    g(1);
}

void g(int);

// 对这个非依赖调用，候选来自模板定义语境
// call<int>() 中的调用使用 g(double)
```

argument is called here as a fixed integer constant, not dependent on `T`. Adding an `g(int)` to the back will not allow it to re-select when instantiation.

This is a question of name search and pool of candidates, and it is not only appropriate to compare the type of parameters close to the call location.

## 06 / Reliance on call: research all functions when instantiation

```cpp
template<class T>
void run(T value) {
    show(value);
}

namespace demo {
    struct Item {};
    void show(Item) {}
}

// run(demo::Item{});
```

Such reliance on calling can be understood as two channels: template Defines the normal undefined search in the context, and the rule-based parameter-related search ADL.

`demo::Item` association namespace includes `demo`, so the corresponding `show` can be found here through ADL. This does not equate to "instantiation position automatically adds all visible functions to the candidate."

```cpp
void g(double);

template<class T>
void run_number(T value) {
    g(value);
}

void g(int);

// run_number(1) 中仍使用 g(double)
```

Inline `int` does not provide a connection like the custom class namespace. The generic overload added after the definition will not automatically add to the candidate pool for this instantiation.

## 07 / Dependent base class: f() different path from this->f()

```cpp
template<class T>
struct X {
    void f() const {}
};

void f() {}

template<class T>
struct Y : X<T> {
    void a() const { f(); }
    void b() const { this->f(); }
};

// Y<int>{}.a() → 全局 f
// Y<int>{}.b() → X<int>::f
```

When template is defined, general undefined search without direct search depends on base class `X<T>`. Naked `f()` found the global function in this group of statements.

`this->f()` Make clear that the current target is being visited by members. In this example, instantiation can then be deconstructed to the members that depend on the base category.

If there is no global `f`, the directly written non-referenced may also be wrong at the template definition. Do not treat the "base category with the same function" as a guarantee that a normal search will find it.



## 08 / Other writing, no mechanical interchange

```cpp
template<class T>
struct Y : X<T> {
    using X<T>::f;

    void a() { f(); }
    void b() { X<T>::f(); }
};
```

`using` can be used to introduce base group members to search, while the visible `X<T>::f()` directly defines the target. Both with `this->f()` No mechanical replacement in all programs: e.g., a visiblely limited call to a false function inhibits a fissure, and the introduction of a statement by a member affects visible overload Gather.

When checking for template error, follow in this order:**Dependency is first looked at, then syntax interpretation, then a search path is listed and a check is made as to whether members and types meet the requirements.**

References:[Standard working draft: name parsing](https://eel.is/c++draft/temp.res.general)、[template Name](https://eel.is/c++draft/temp.names)、[Dependence type and base category](https://eel.is/c++draft/temp.dep.type)、[Reliance on calling candidates](https://eel.is/c++draft/temp.dep.candidate)、[False function call](https://eel.is/c++draft/class.virtual). The example in the text is a presentation session, which was not compiled and executed.
