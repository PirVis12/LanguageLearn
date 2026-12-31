package com.languagelearn.classroom;

/** What was asked for is allowed, but not together with what is there already. */
public class ClassroomConflictException extends RuntimeException {
  public ClassroomConflictException(String message) {
    super(message);
  }
}
