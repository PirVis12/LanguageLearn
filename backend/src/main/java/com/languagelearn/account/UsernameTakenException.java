package com.languagelearn.account;

public class UsernameTakenException extends RuntimeException {
  public UsernameTakenException() {
    super("The username is taken");
  }
}
