package com.languagelearn.account;

/** The new password is only for changing it. */
public record PasswordRequest(String password, String newPassword) {
  /** Without the passwords, so that they cannot end up in a log. */
  @Override
  public String toString() {
    return "PasswordRequest[]";
  }
}
