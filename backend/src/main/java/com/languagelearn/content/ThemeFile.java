package com.languagelearn.content;

import java.util.List;

/** One file in {@code content/themes}. */
public record ThemeFile(
    String id, int position, Text name, String picture, List<LessonEntry> lessons) {

  boolean hasWordWithPicture(String file) {
    return lessons.stream()
        .flatMap(lesson -> lesson.words().stream())
        .anyMatch(word -> word.picture().file().equals(file));
  }

  public record Text(String nb, String en) {}

  public record LessonEntry(String id, List<WordEntry> words) {}

  /** {@code hint} is null for a word without one. */
  public record WordEntry(
      String id, String tamil, String latin, Text meaning, HintEntry hint, PictureEntry picture) {}

  public record HintEntry(String tamil, String latin) {}

  /** {@code cropped} is null for drawings. */
  public record PictureEntry(
      String file, String source, String author, String licence, Boolean cropped) {}
}
