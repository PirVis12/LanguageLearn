package com.languagelearn.child;

/** Has only a nickname and an animal, on purpose. This is also what the API sends. */
public record Child(long id, String nickname, String animal) {
  /** Without the nickname, so that it cannot end up in a log. */
  @Override
  public String toString() {
    return "Child[id=" + id + "]";
  }
}
