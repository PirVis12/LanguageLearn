package com.languagelearn.classroom;

public record CodeRequest(String code) {
  /** Without the code, so that it cannot end up in a log. */
  @Override
  public String toString() {
    return "CodeRequest[]";
  }
}
