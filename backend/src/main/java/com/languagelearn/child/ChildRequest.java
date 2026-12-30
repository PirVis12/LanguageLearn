package com.languagelearn.child;

public record ChildRequest(String nickname, String animal) {
  /** Without the nickname, so that it cannot end up in a log. */
  @Override
  public String toString() {
    return "ChildRequest[animal=" + animal + "]";
  }
}
