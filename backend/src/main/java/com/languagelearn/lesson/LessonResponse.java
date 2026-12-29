package com.languagelearn.lesson;

import java.util.List;

public record LessonResponse(String id, List<WordResponse> words) {

  public record WordResponse(
      String id,
      String tamil,
      String latin,
      TextResponse meaning,
      String pictureUrl,
      String audioUrl,
      boolean approved) {}

  static LessonResponse from(Lesson lesson) {
    return new LessonResponse(
        lesson.getId(), lesson.getWords().stream().map(LessonResponse::toWord).toList());
  }

  private static WordResponse toWord(Word word) {
    return new WordResponse(
        word.getId(),
        word.getTamil(),
        word.getLatin(),
        new TextResponse(word.getMeaningNb(), word.getMeaningEn()),
        "/media/pictures/" + word.getPicture(),
        word.getAudio() == null ? null : "/media/" + word.getAudio(),
        word.isApproved());
  }
}
