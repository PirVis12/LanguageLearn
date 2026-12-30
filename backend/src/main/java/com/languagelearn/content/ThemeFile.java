package com.languagelearn.content;

import java.util.List;

/** One file in {@code content/themes}. */
public record ThemeFile(
    String id, int position, Text name, String picture, List<LessonEntry> lessons) {

  public record Text(String nb, String en) {}

  public record LessonEntry(String id, List<WordEntry> words) {}

  public record WordEntry(
      String id, String tamil, String latin, Text meaning, PictureEntry picture) {}

  /** {@code cropped} is null for drawings. */
  public record PictureEntry(
      String file, String source, String author, String licence, Boolean cropped) {}
}
