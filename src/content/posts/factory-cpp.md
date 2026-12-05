---
title: "Factory Pattern in C++"
date: 2018-09-12T21:00:00-04:00
description: "The factory pattern in C++ with examples: how moving object creation behind a factory removes explicit dependencies from client code."
legacyUrls:
  - /design/2018/09/13/factory-cpp.html
  - /design/2018/09/12/factory-cpp.html
---
The factory pattern is part of a class of design patterns called
creational design patterns, and
the point of the factory pattern is to remove the explicit instantiation
of a class out of a user's code to reduce dependencies.

Let's talk about some code in a library. Let's say I had some classes.
```cpp
#include <iostream>

class Animal{
public:
    virtual void MakeNoise() = 0;
    virtual ~Animal(){}
};

class Dog : public Animal {
public:
    virtual void MakeNoise(){
        std::cout << "Woof woof!" << std::endl;
    }
};

class Cat : public Animal {
public:
    virtual void MakeNoise(){
        std::cout << "Meow!" << std::endl;
    }
};
```
So there is a `Dog` class, which inherits from `Animal`, and a `Cat` class,
which also inherits from `Animal`.
Let's take a look at some client code using these classes.
```cpp
#include <iostream>

int main(){
    int type = 0;

    Animal *animalPtr = nullptr;

    std::cin >> type;

    if(type == 0){
        animalPtr = new Cat();
    }
    else if(type == 1){
        animalPtr = new Dog();
    }

    animalPtr->MakeNoise();

    return 0;
}
```

So in this client's code, the client reads in an integer, and then uses
that integer to determine what dynamic type `animalPtr` should be.

What if I decide to add a new animal to my animal kingdom?

```cpp
class Bird : public Animal{
    virtual void MakeNoise(){
        std::cout << "Chirp chirp!" << std::endl;
    }
};
```
Now, the client's code must be recompiled to account for the new animal
that can be instantiated. The client must add a new
`else if` chain to account for the new Bird animal. 
As in, the client's code depends on my
class definitions for my animals.

The solution to this problem is known as the factory pattern.
The factory pattern provides a method to instantiate other classes,
thus decoupling the responsibility for instantiation from a client's code.

<script src="https://gist.github.com/cmorterud/04f33ff8eb1bcfba0138f0e945671d7b.js"></script>

Of course, in this example, everything is in the same file, but if `main`
and the library code (`Cat`, `Dog`, `Animal`, `AnimalFactory`)
were in separate files, a new class definition derived from Animal
would not require a code change on the client side, because
the responsibility for instantiation is on `AnimalFactory`, which
is part of the library code.

Please feel free to message me on [LinkedIn](https://www.linkedin.com/in/codymorterud/)
with any additional questions or concerns.
