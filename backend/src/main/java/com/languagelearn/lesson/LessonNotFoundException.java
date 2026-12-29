package com.languagelearn.lesson;

public class LessonNotFoundException extends RuntimeException {
  public LessonNotFoundException(String id) {
    super("No lesson with id " + id);
  }
}
