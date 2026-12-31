package com.languagelearn.lesson;

import java.util.List;

/**
 * {@code earlier} has the words of each lesson before this one, for repeating some of them. They
 * are kept apart, because words from different lessons can be too alike to choose between.
 */
public record LessonResponse(
    String id, String themeId, List<WordResponse> words, List<List<WordResponse>> earlier) {

  public record WordResponse(
      String id,
      String tamil,
      String latin,
      TextResponse meaning,
      String pictureUrl,
      HintResponse hint,
      boolean approved) {}

  public record HintResponse(String tamil, String latin, boolean approved) {}

  static LessonResponse from(Lesson lesson, List<Lesson> earlier) {
    return new LessonResponse(
        lesson.getId(),
        lesson.getTheme().getId(),
        toWords(lesson),
        earlier.stream().map(LessonResponse::toWords).toList());
  }

  private static List<WordResponse> toWords(Lesson lesson) {
    return lesson.getWords().stream().map(LessonResponse::toWord).toList();
  }

  private static WordResponse toWord(Word word) {
    return new WordResponse(
        word.getId(),
        word.getTamil(),
        word.getLatin(),
        new TextResponse(word.getMeaningNb(), word.getMeaningEn()),
        "/media/pictures/" + word.getPicture().file(),
        toHint(word.getHint()),
        word.isApproved());
  }

  private static HintResponse toHint(Hint hint) {
    return hint == null ? null : new HintResponse(hint.tamil(), hint.latin(), hint.approved());
  }
}
