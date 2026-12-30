package com.languagelearn.lesson;

import java.util.List;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api")
public class LessonController {
  private final LessonService service;

  public LessonController(LessonService service) {
    this.service = service;
  }

  @GetMapping("/themes")
  public List<ThemeResponse> themes() {
    return service.findThemes();
  }

  @GetMapping("/credits")
  public List<CreditResponse> credits() {
    return service.findCredits();
  }

  @GetMapping("/lessons/{id}")
  public LessonResponse lesson(@PathVariable String id) {
    return service.findLesson(id);
  }
}
