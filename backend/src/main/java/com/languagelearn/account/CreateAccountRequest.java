package com.languagelearn.account;

public record CreateAccountRequest(String username, String password) {
  /** Without the password, so that it cannot end up in a log. */
  @Override
  public String toString() {
    return "CreateAccountRequest[username=" + username + "]";
  }
}
