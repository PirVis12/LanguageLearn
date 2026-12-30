package com.languagelearn.child;

public class AnimalTakenException extends RuntimeException {
  public AnimalTakenException() {
    super("Another child has this animal");
  }
}
