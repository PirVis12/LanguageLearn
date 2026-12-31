package com.languagelearn.classroom;

/** Also when the classroom belongs to another teacher, so that nobody learns that it exists. */
public class ClassroomNotFoundException extends RuntimeException {
  public ClassroomNotFoundException() {
    super("No such classroom");
  }
}
