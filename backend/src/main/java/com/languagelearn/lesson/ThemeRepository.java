package com.languagelearn.lesson;

import java.util.List;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;

public interface ThemeRepository extends JpaRepository<Theme, String> {
  @EntityGraph(attributePaths = "lessons")
  List<Theme> findAllByOrderByPosition();
}
