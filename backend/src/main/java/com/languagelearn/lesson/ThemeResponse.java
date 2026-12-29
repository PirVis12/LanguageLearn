package com.languagelearn.lesson;

import java.util.List;

public record ThemeResponse(
    String id, TextResponse name, String pictureUrl, List<String> lessonIds) {

  static ThemeResponse from(Theme theme) {
    return new ThemeResponse(
        theme.getId(),
        new TextResponse(theme.getNameNb(), theme.getNameEn()),
        "/media/pictures/" + theme.getPicture(),
        theme.getLessons().stream().map(Lesson::getId).toList());
  }
}
