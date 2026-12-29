package com.languagelearn.lesson;

import java.util.List;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@Transactional(readOnly = true)
public class LessonService {
  private final ThemeRepository themes;
  private final LessonRepository lessons;

  public LessonService(ThemeRepository themes, LessonRepository lessons) {
    this.themes = themes;
    this.lessons = lessons;
  }

  public List<ThemeResponse> findThemes() {
    return themes.findAllByOrderByPosition().stream().map(ThemeResponse::from).toList();
  }

  public LessonResponse findLesson(String id) {
    return lessons
        .findWithWordsById(id)
        .map(LessonResponse::from)
        .orElseThrow(() -> new LessonNotFoundException(id));
  }
}
