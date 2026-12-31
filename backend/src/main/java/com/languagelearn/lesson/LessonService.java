package com.languagelearn.lesson;

import java.util.List;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@Transactional(readOnly = true)
public class LessonService {
  private final ThemeRepository themes;
  private final LessonRepository lessons;
  private final WordRepository words;

  public LessonService(ThemeRepository themes, LessonRepository lessons, WordRepository words) {
    this.themes = themes;
    this.lessons = lessons;
    this.words = words;
  }

  public List<ThemeResponse> findThemes() {
    return themes.findAllByOrderByPosition().stream().map(ThemeResponse::from).toList();
  }

  /** Unapproved words are not in the database, so their pictures are not listed. */
  public List<CreditResponse> findCredits() {
    return words.findAllWithoutLicence(Picture.OWN_DRAWING).stream()
        .map(CreditResponse::from)
        .toList();
  }

  public LessonResponse findLesson(String id) {
    return lessons
        .findWithWordsById(id)
        .map(lesson -> LessonResponse.from(lesson, lessons.findAllBefore(id)))
        .orElseThrow(() -> new LessonNotFoundException(id));
  }
}
