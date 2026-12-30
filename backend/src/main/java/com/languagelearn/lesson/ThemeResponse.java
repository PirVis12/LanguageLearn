package com.languagelearn.lesson;

import java.util.List;

public record ThemeResponse(
    String id, TextResponse name, String pictureUrl, List<LessonSummary> lessons) {

  /** A lesson is shown with the picture of its first word. */
  public record LessonSummary(String id, String pictureUrl) {}

  static ThemeResponse from(Theme theme) {
    return new ThemeResponse(
        theme.getId(),
        new TextResponse(theme.getNameNb(), theme.getNameEn()),
        "/media/pictures/" + theme.getPicture(),
        theme.getLessons().stream().map(ThemeResponse::toSummary).toList());
  }

  private static LessonSummary toSummary(Lesson lesson) {
    return new LessonSummary(
        lesson.getId(), "/media/pictures/" + lesson.getWords().getFirst().getPicture().file());
  }
}
