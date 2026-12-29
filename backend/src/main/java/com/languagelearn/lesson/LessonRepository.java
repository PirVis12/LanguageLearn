package com.languagelearn.lesson;

import java.util.Optional;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;

public interface LessonRepository extends JpaRepository<Lesson, String> {
  @EntityGraph(attributePaths = "words")
  Optional<Lesson> findWithWordsById(String id);
}
