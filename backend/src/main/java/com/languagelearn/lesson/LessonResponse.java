package com.languagelearn.lesson;

import java.util.List;

public record LessonResponse(String id, String themeId, List<WordResponse> words) {

  public record WordResponse(
      String id,
      String tamil,
      String latin,
      TextResponse meaning,
      String pictureUrl,
      boolean approved) {}

  static LessonResponse from(Lesson lesson) {
    return new LessonResponse(
        lesson.getId(),
        lesson.getTheme().getId(),
        lesson.getWords().stream().map(LessonResponse::toWord).toList());
  }

  private static WordResponse toWord(Word word) {
    return new WordResponse(
        word.getId(),
        word.getTamil(),
        word.getLatin(),
        new TextResponse(word.getMeaningNb(), word.getMeaningEn()),
        "/media/pictures/" + word.getPicture().file(),
        word.isApproved());
  }
}
