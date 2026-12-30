package com.languagelearn.child;

/** Also when the child belongs to another account, so that nobody learns that it exists. */
public class ChildNotFoundException extends RuntimeException {
  public ChildNotFoundException() {
    super("No such child");
  }
}
